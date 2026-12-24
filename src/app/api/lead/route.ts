import { NextResponse } from "next/server";
import {
  parseAttribution,
  sendLeadEmails,
  type PodiumLead,
} from "@/lib/podium-lead-email";
import { forwardLeadToPodiumWebhook } from "@/lib/podium-webhook";

/**
 * POST /api/lead
 *
 * Server-side handler for website lead capture channels:
 *  - "popup": GiftCardPopup (firstName, lastName, phone, email, consents,
 *             reCAPTCHA). Channel value when omitted, for back-compat with
 *             already-deployed popup clients.
 *  - "chat":  Decision-tree chatbot (firstName, phone, optional interest +
 *             note + tags). No email, no captcha.
 *  - "membership": Membership join form (name, optional email, phone, tier,
 *             SMS consents). No captcha.
 *
 * Every channel is delivered by Resend to Podium's intake inbox and the
 * R&R internal lead inbox. When PODIUM_WEBHOOK_URL is set, the same lead
 * is also forwarded to that webhook. Webhook failures never fail the
 * visitor's submission. Anything that touches RECAPTCHA_SECRET_KEY or
 * RESEND_API_KEY MUST stay in this file (or other server-only files).
 */

type Channel = "popup" | "chat" | "membership";

type LeadPayload = {
  channel?: unknown;
  // Shared
  firstName?: unknown;
  phone?: unknown;
  // Popup only
  lastName?: unknown;
  email?: unknown;
  consentTransactional?: unknown;
  consentMarketing?: unknown;
  captchaToken?: unknown;
  captchaBlocked?: unknown;
  // Chat only
  interest?: unknown;
  note?: unknown;
  tags?: unknown;
  attribution?: unknown;
};

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

// Phone validation: keep it loose enough to accept international numbers and
// common formatting (spaces, dashes, parens, leading +), but reject obvious
// garbage like "abc". Minimum digit count covers NANP (10) and the shortest
// realistic international numbers we expect to see.
const MIN_PHONE_DIGITS = 10;
function isValidPhone(v: unknown): v is string {
  if (typeof v !== "string") return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= MIN_PHONE_DIGITS;
}

function resolveChannel(v: unknown): Channel {
  if (v === "chat") return "chat";
  if (v === "membership") return "membership";
  return "popup";
}

// In-memory sliding-window rate limiter. NOTE: this is per server instance, so
// at scale a determined attacker hitting multiple instances gets effectively
// `limit × instance_count` capacity. Treat this as a first line of defense
// against trivial abuse; durable limiting belongs at the edge.
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_PER_WINDOW = 5;
const rateBuckets = new Map<string, number[]>();

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const hits = (rateBuckets.get(ip) ?? []).filter((t) => t > cutoff);
  if (hits.length >= RATE_LIMIT_PER_WINDOW) {
    rateBuckets.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateBuckets.set(ip, hits);
  // Opportunistic cleanup: when the map grows past a soft cap, drop entries
  // whose newest hit is already outside the window.
  if (rateBuckets.size > 1000) {
    for (const [k, v] of rateBuckets) {
      if (v.length === 0 || v[v.length - 1] <= cutoff) rateBuckets.delete(k);
    }
  }
  return false;
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: LeadPayload;
  try {
    body = (await req.json()) as LeadPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const channel = resolveChannel(body.channel);
  if (channel === "chat") return handleChat(body);
  if (channel === "membership") return handleMembership(body);
  return handlePopup(req, body);
}

async function deliverLead(lead: PodiumLead) {
  const [result] = await Promise.all([
    sendLeadEmails(lead),
    forwardLeadToPodiumWebhook(lead),
  ]);
  if (result.ok) return { ok: true as const };

  if (result.failed.length === 0) {
    console.error("[/api/lead] lead email is not configured:", result.error);
    return {
      ok: false as const,
      status: 500,
      error: "Server is not configured to accept submissions",
    };
  }

  if (result.succeeded.length > 0) {
    console.error("[/api/lead] lead email partial failure:", {
      succeeded: result.succeeded,
      failed: result.failed,
    });
  } else {
    console.error("[/api/lead] lead email delivery failed:", result.failed);
  }

  return {
    ok: false as const,
    status: 502,
    error: "Could not record your submission. Please try again.",
  };
}

/* ----------------- popup channel ----------------- */

async function handlePopup(req: Request, body: LeadPayload) {
  const fieldErrors: string[] = [];
  if (!isNonEmptyString(body.firstName)) fieldErrors.push("firstName");
  if (!isNonEmptyString(body.lastName)) fieldErrors.push("lastName");
  if (!isValidPhone(body.phone)) fieldErrors.push("phone");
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
        "[/api/lead] RECAPTCHA_SECRET_KEY is not set. Refusing all submissions",
      );
      return NextResponse.json(
        { error: "Server is not configured to accept submissions" },
        { status: 500 },
      );
    }

    // The forwarded IP is optional but improves Google's signal. Vercel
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

  console.log("[/api/lead] popup lead:", {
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

  const submittedAt = new Date().toISOString();
  const delivery = await deliverLead({
    formName: "Lead Magnet Popup",
    firstName: (body.firstName as string).trim(),
    lastName: (body.lastName as string).trim(),
    email: (body.email as string).trim(),
    phone: (body.phone as string).trim(),
    tier: undefined,
    consentTransactional: true,
    consentMarketing: body.consentMarketing === true,
    submittedAt,
    attribution: parseAttribution(body.attribution),
    captchaVerified,
  });

  if (!delivery.ok) {
    return NextResponse.json(
      { error: delivery.error },
      { status: delivery.status },
    );
  }

  return NextResponse.json({ ok: true, captchaVerified });
}

/* ----------------- chat channel ----------------- */

async function handleChat(body: LeadPayload) {
  const fieldErrors: string[] = [];
  if (!isNonEmptyString(body.firstName)) fieldErrors.push("firstName");
  if (!isValidPhone(body.phone)) fieldErrors.push("phone");

  if (fieldErrors.length > 0) {
    return NextResponse.json(
      { error: "Missing or invalid fields", fields: fieldErrors },
      { status: 400 },
    );
  }

  const clientTags = Array.isArray(body.tags)
    ? body.tags.filter(isNonEmptyString)
    : [];
  const tags = ["website-chat", ...clientTags.filter((t) => t !== "website-chat")];

  const interest = isNonEmptyString(body.interest) ? body.interest : undefined;
  const note = isNonEmptyString(body.note) ? body.note : undefined;
  const submittedAt = new Date().toISOString();

  console.log("[/api/lead] chat lead:", {
    firstName: body.firstName,
    phone: body.phone,
    interest,
    note,
    tags,
    receivedAt: submittedAt,
  });

  const delivery = await deliverLead({
    formName: "Website Chat",
    firstName: (body.firstName as string).trim(),
    lastName: "",
    email: "",
    phone: (body.phone as string).trim(),
    tier: undefined,
    consentTransactional: false,
    consentMarketing: false,
    submittedAt,
    attribution: parseAttribution(body.attribution),
    interest,
    note,
    tags,
  });

  if (!delivery.ok) {
    return NextResponse.json(
      { error: delivery.error },
      { status: delivery.status },
    );
  }

  return NextResponse.json({ ok: true });
}

/* ----------------- membership channel ----------------- */

// Membership join form (name, optional email, phone, interested tier, SMS
// consents). Unlike the popup, there is no captcha. The full name is split
// into first/last on the first space. The chosen tier flows through as
// `interest` / `tier`.
async function handleMembership(body: LeadPayload) {
  const fieldErrors: string[] = [];
  if (!isNonEmptyString(body.firstName)) fieldErrors.push("firstName");
  if (!isValidPhone(body.phone)) fieldErrors.push("phone");
  // Email is optional, but if present it must be well-formed.
  const hasEmail = isNonEmptyString(body.email);
  if (hasEmail && !EMAIL_RE.test(body.email as string)) {
    fieldErrors.push("email");
  }
  if (body.consentTransactional !== true) {
    fieldErrors.push("consentTransactional");
  }

  if (fieldErrors.length > 0) {
    return NextResponse.json(
      { error: "Missing or invalid fields", fields: fieldErrors },
      { status: 400 },
    );
  }

  const fullName = (body.firstName as string).trim();
  const spaceIdx = fullName.indexOf(" ");
  const firstName = spaceIdx === -1 ? fullName : fullName.slice(0, spaceIdx);
  const lastName = spaceIdx === -1 ? "" : fullName.slice(spaceIdx + 1).trim();

  const interest = isNonEmptyString(body.interest) ? body.interest : undefined;
  const tierTag = interest?.includes("Refine")
    ? "membership-refine"
    : interest?.includes("Rejuvenate")
      ? "membership-rejuvenate"
      : undefined;
  const tags = ["membership-lead", ...(tierTag ? [tierTag] : [])];

  const email = hasEmail ? (body.email as string).trim() : "";
  const phone = (body.phone as string).trim();
  const consentMarketing = body.consentMarketing === true;
  const submittedAt = new Date().toISOString();

  const delivery = await deliverLead({
    formName: "Membership Form",
    firstName,
    lastName,
    email,
    phone,
    tier: interest,
    consentTransactional: true,
    consentMarketing,
    submittedAt,
    attribution: parseAttribution(body.attribution),
    interest,
    tags,
  });

  if (!delivery.ok) {
    return NextResponse.json(
      { error: delivery.error },
      { status: delivery.status },
    );
  }

  return NextResponse.json({ ok: true });
}
