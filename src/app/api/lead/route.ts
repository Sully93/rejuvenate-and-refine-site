import { NextResponse } from "next/server";

/**
 * POST /api/lead
 *
 * Server-side handler for the GiftCardPopup lead capture. Two jobs:
 *  1. Verify the reCAPTCHA token against Google using the Secret Key.
 *  2. Hand the lead off to GoHighLevel (TODO; for now the lead is logged).
 *
 * Anything that touches RECAPTCHA_SECRET_KEY MUST stay in this file (or
 * other server-only files) — never expose it to the browser.
 */

type LeadPayload = {
  firstName?: unknown;
  lastName?: unknown;
  phone?: unknown;
  email?: unknown;
  consentTransactional?: unknown;
  consentMarketing?: unknown;
  captchaToken?: unknown;
  // Client-side flag: the reCAPTCHA widget never loaded for this user
  // (ad-blocker, corporate proxy, etc.) so they bypassed verification.
  // Accept on the server but flag the lead for manual review.
  captchaBlocked?: unknown;
};

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

export async function POST(req: Request) {
  let body: LeadPayload;
  try {
    body = (await req.json()) as LeadPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const fieldErrors: string[] = [];
  if (!isNonEmptyString(body.firstName)) fieldErrors.push("firstName");
  if (!isNonEmptyString(body.lastName)) fieldErrors.push("lastName");
  if (!isNonEmptyString(body.phone)) fieldErrors.push("phone");
  if (!isNonEmptyString(body.email) || !EMAIL_RE.test(body.email as string)) {
    fieldErrors.push("email");
  }
  if (body.consentTransactional !== true) {
    fieldErrors.push("consentTransactional");
  }

  // Captcha gate: the client must either send a verifiable token, or send
  // captchaBlocked === true to claim the widget failed to load for them. The
  // bypass path is logged distinctly so the inbox can audit it.
  const hasToken = isNonEmptyString(body.captchaToken);
  const claimsBlocked = body.captchaBlocked === true;
  if (!hasToken && !claimsBlocked) {
    fieldErrors.push("captchaToken");
  }

  if (fieldErrors.length > 0) {
    return NextResponse.json(
      { error: "Missing or invalid fields", fields: fieldErrors },
      { status: 400 },
    );
  }

  let captchaHostname: string | undefined;
  let captchaTimestamp: string | undefined;
  let captchaVerified = false;

  if (hasToken) {
    const secret = process.env.RECAPTCHA_SECRET_KEY;
    if (!secret) {
      console.error(
        "[/api/lead] RECAPTCHA_SECRET_KEY is not set — refusing all submissions",
      );
      return NextResponse.json(
        { error: "Server is not configured to accept submissions" },
        { status: 500 },
      );
    }

    // The forwarded IP is optional but improves Google's signal. Cloudflare
    // and most reverse proxies set x-forwarded-for.
    const forwardedFor = req.headers.get("x-forwarded-for");
    const remoteIp = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : undefined;

    const verifyParams = new URLSearchParams({
      secret,
      response: body.captchaToken as string,
    });
    if (remoteIp) verifyParams.set("remoteip", remoteIp);

    let verification: {
      success?: boolean;
      "error-codes"?: string[];
      hostname?: string;
      challenge_ts?: string;
    };
    try {
      const verifyRes = await fetch(VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyParams,
      });
      verification = (await verifyRes.json()) as typeof verification;
    } catch (err) {
      console.error("[/api/lead] reCAPTCHA verification request failed:", err);
      return NextResponse.json(
        { error: "Could not reach reCAPTCHA verification service" },
        { status: 502 },
      );
    }

    if (!verification.success) {
      return NextResponse.json(
        {
          error: "reCAPTCHA verification failed",
          details: verification["error-codes"] ?? [],
        },
        { status: 400 },
      );
    }

    captchaHostname = verification.hostname;
    captchaTimestamp = verification.challenge_ts;
    captchaVerified = true;
  }

  // Server-side log: the full lead. Useful for auditing and for replaying
  // any submission whose GHL hand-off failed.
  console.log("[/api/lead] lead:", {
    firstName: body.firstName,
    lastName: body.lastName,
    phone: body.phone,
    email: body.email,
    consentMarketing: body.consentMarketing === true,
    captchaVerified,
    captchaHostname,
    captchaTimestamp,
    receivedAt: new Date().toISOString(),
  });

  const ghlResult = await submitToGhl({
    firstName: body.firstName as string,
    lastName: body.lastName as string,
    email: body.email as string,
    phone: body.phone as string,
    consentTransactional: true,
    consentMarketing: body.consentMarketing === true,
    captchaVerified,
    captchaHostname,
    submittedAt: new Date().toISOString(),
  });

  if (!ghlResult.ok) {
    console.error("[/api/lead] GHL hand-off failed:", ghlResult.error);
    return NextResponse.json(
      { error: "Could not record your submission. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, captchaVerified });
}

/* ----------------- GoHighLevel hand-off ----------------- */

/**
 * Forwards a verified lead to the GoHighLevel "Website Lead Magnet Popup"
 * workflow via its Inbound Webhook trigger. The workflow handles contact
 * create/update, tagging, and any follow-up automations on the GHL side.
 *
 * GHL_WEBHOOK_URL is treated as a credential — never expose it to the
 * browser. The route handler is a server entry point, so the value stays
 * server-side by construction.
 */
const GHL_REQUEST_TIMEOUT_MS = 10_000;

type GhlSubmitInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  consentTransactional: boolean;
  consentMarketing: boolean;
  captchaVerified: boolean;
  captchaHostname: string | undefined;
  submittedAt: string;
};

async function submitToGhl(
  input: GhlSubmitInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const url = process.env.GHL_WEBHOOK_URL;
  if (!url) {
    return { ok: false, error: "GHL_WEBHOOK_URL is not configured" };
  }

  // Tag list mirrors the sample payload that taught GHL the field shape.
  // Keep this aligned with the "Add Contact Tag" action in the workflow.
  const tags = ["lead-magnet-popup"];
  if (input.consentMarketing) tags.push("marketing-opt-in");

  const payload = {
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    consentTransactional: input.consentTransactional,
    consentMarketing: input.consentMarketing,
    source: "Website Lead Magnet Popup",
    submittedAt: input.submittedAt,
    captchaVerified: input.captchaVerified,
    captchaHostname: input.captchaHostname ?? "",
    tags,
  };

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    GHL_REQUEST_TIMEOUT_MS,
  );

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        error: `GHL responded ${res.status}: ${text.slice(0, 500)}`,
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timeout);
  }
}
