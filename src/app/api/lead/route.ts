import { NextResponse } from "next/server";
import {
  parseAttribution,
  sendPodiumLeadEmail,
  type PodiumLead,
} from "@/lib/podium-lead-email";

/**
 * POST /api/lead
 *
 * Server-side handler for two lead capture channels:
 *  - "popup": GiftCardPopup (firstName, lastName, phone, email, consents,
 *             reCAPTCHA). Channel value when omitted, for back-compat with
 *             already-deployed popup clients.
 *  - "chat":  Decision-tree chatbot (firstName, phone, optional interest +
 *             note + tags). No email, no captcha.
 *
 * Both channels share the same GoHighLevel webhook hand-off; only validation
 * and payload mapping differ. Anything that touches RECAPTCHA_SECRET_KEY
 * MUST stay in this file (or other server-only files) — never expose it to
 * the browser.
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
// realistic international numbers we expect to see. Stricter validation
// (E.164, regional rules) happens downstream in GHL.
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

// In-memory sliding-window rate limiter. NOTE: this is per Worker isolate, so
// at scale a determined attacker hitting multiple isolates gets effectively
// `limit × isolate_count` capacity. Treat this as a first line of defense
// against trivial abuse; durable cross-isolate limiting belongs at the edge
// (Cloudflare WAF / Rate Limiting binding).
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_PER_WINDOW = 5;
const rateBuckets = new Map<string, number[]>();

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("cf-connecting-ip") ?? "unknown";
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
  const ghlResult = await deliverLead(
    {
      channel: "popup",
      firstName: body.firstName as string,
      lastName: body.lastName as string,
      email: body.email as string,
      phone: body.phone as string,
      consentTransactional: true,
      consentMarketing: body.consentMarketing === true,
      captchaVerified,
      captchaHostname,
      submittedAt,
    },
    {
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
    },
  );

  if (!ghlResult.ok) {
    console.error("[/api/lead] GHL hand-off failed:", ghlResult.error);
    return NextResponse.json(
      { error: "Could not record your submission. Please try again." },
      { status: 502 },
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

  // Client-sent tags are merged with the channel default. The first tag in
  // the array becomes the `tag` scalar in the GHL payload (the workflow's
  // Add Tag action binds to {{inboundWebhookRequest.tag}}), so "website-chat"
  // must come first.
  const clientTags = Array.isArray(body.tags)
    ? body.tags.filter(isNonEmptyString)
    : [];
  const tags = ["website-chat", ...clientTags.filter((t) => t !== "website-chat")];

  const interest = isNonEmptyString(body.interest) ? body.interest : undefined;
  const note = isNonEmptyString(body.note) ? body.note : undefined;

  console.log("[/api/lead] chat lead:", {
    firstName: body.firstName,
    phone: body.phone,
    interest,
    note,
    tags,
    receivedAt: new Date().toISOString(),
  });

  const ghlResult = await submitToGhl({
    channel: "chat",
    firstName: body.firstName as string,
    phone: body.phone as string,
    interest,
    note,
    extraTags: tags,
    submittedAt: new Date().toISOString(),
  });

  if (!ghlResult.ok) {
    console.error("[/api/lead] GHL hand-off failed:", ghlResult.error);
    return NextResponse.json(
      { error: "Could not record your submission. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}

/* ----------------- membership channel ----------------- */

// Membership join form (name, optional email, phone, interested tier, SMS
// consents). Unlike the popup, there is no captcha — it is a low-friction
// "become a member" form. The full name is split into first/last on the first
// space so GHL's Create/Update Contact mapping stays populated. The chosen tier
// flows through as `interest`, and the primary tag is "membership-lead" (the
// scalar the GHL Add Tag action binds to) followed by a per-tier tag.
function handleMembership(body: LeadPayload) {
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
  // Derive a stable per-tier tag from the interest label.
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

  return deliverLead(
    {
      channel: "membership",
      firstName,
      lastName,
      email,
      phone,
      consentTransactional: true,
      consentMarketing,
      interest,
      extraTags: tags,
      submittedAt,
    },
    {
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
    },
  ).then((ghlResult) => {
    if (!ghlResult.ok) {
      console.error("[/api/lead] GHL hand-off failed:", ghlResult.error);
      return NextResponse.json(
        { error: "Could not record your submission. Please try again." },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true });
  });
}

/* ----------------- lead delivery ----------------- */

// GHL stays the system of record while Podium intake is being verified, so
// only a GHL failure fails the request. A Podium email failure is logged.
async function deliverLead(ghlInput: GhlSubmitInput, podiumLead: PodiumLead) {
  const [ghlResult, emailResult] = await Promise.all([
    submitToGhl(ghlInput),
    sendPodiumLeadEmail(podiumLead),
  ]);
  if (!emailResult.ok) {
    console.error("[/api/lead] Podium lead email failed:", emailResult.error);
  }
  return ghlResult;
}

/* ----------------- GoHighLevel hand-off ----------------- */

/**
 * Forwards a verified lead to the GoHighLevel "Website Lead Magnet" workflow
 * via its Inbound Webhook trigger. The payload includes a scalar `tag` field
 * the workflow's Add Tag action can bind to ({{inboundWebhookRequest.tag}})
 * so the channel-default tag flows through automatically. The full `tags`
 * array is also sent for audit and future fan-out.
 *
 * Source-based differentiation is the primary channel discriminator: every
 * popup lead has source "Website Lead Magnet Popup" and every chat lead has
 * source "Website Chatbot", regardless of whether the Add Tag action is
 * configured correctly on the GHL side.
 *
 * GHL_WEBHOOK_URL is treated as a credential — never expose it to the
 * browser. The route handler is a server entry point, so the value stays
 * server-side by construction.
 */
const GHL_REQUEST_TIMEOUT_MS = 10_000;

type PopupGhlInput = {
  channel: "popup";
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

type ChatGhlInput = {
  channel: "chat";
  firstName: string;
  phone: string;
  interest: string | undefined;
  note: string | undefined;
  extraTags: string[];
  submittedAt: string;
};

type MembershipGhlInput = {
  channel: "membership";
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  consentTransactional: boolean;
  consentMarketing: boolean;
  interest: string | undefined;
  extraTags: string[];
  submittedAt: string;
};

type GhlSubmitInput = PopupGhlInput | ChatGhlInput | MembershipGhlInput;

async function submitToGhl(
  input: GhlSubmitInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const url = process.env.GHL_WEBHOOK_URL;
  if (!url) {
    return { ok: false, error: "GHL_WEBHOOK_URL is not configured" };
  }

  const payload = input.channel === "popup"
    ? buildPopupPayload(input)
    : input.channel === "membership"
      ? buildMembershipPayload(input)
      : buildChatPayload(input);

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

function buildPopupPayload(input: PopupGhlInput) {
  const tags = ["lead-magnet-popup"];
  if (input.consentMarketing) tags.push("marketing-opt-in");

  return {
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
    // `tag` is the scalar the GHL workflow's Add Tag action binds to
    // ({{inboundWebhookRequest.tag}}). `tags` keeps the full list for audit
    // and for any future workflow that wants to fan out by tag.
    tag: tags[0],
    tags,
  };
}

function buildChatPayload(input: ChatGhlInput) {
  return {
    firstName: input.firstName.trim(),
    // GHL expects lastName/email shape even from the chat channel — passing
    // empty strings keeps the Create/Update Contact mapping in the workflow
    // happy without forking it.
    lastName: "",
    email: "",
    phone: input.phone.trim(),
    consentTransactional: false,
    consentMarketing: false,
    source: "Website Chatbot",
    submittedAt: input.submittedAt,
    captchaVerified: false,
    captchaHostname: "",
    // `tag` is the scalar bound by the GHL Add Tag action. `extraTags[0]`
    // is always "website-chat" — that's what /api/lead's chat branch
    // guarantees when it merges client tags with the channel default.
    tag: input.extraTags[0] ?? "website-chat",
    tags: input.extraTags,
    interest: input.interest ?? "",
    note: input.note ?? "",
  };
}

function buildMembershipPayload(input: MembershipGhlInput) {
  return {
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    consentTransactional: input.consentTransactional,
    consentMarketing: input.consentMarketing,
    source: "Website Membership Form",
    submittedAt: input.submittedAt,
    captchaVerified: false,
    captchaHostname: "",
    // `tag` is the scalar bound by the GHL Add Tag action. `extraTags[0]`
    // is always "membership-lead" — guaranteed by handleMembership.
    tag: input.extraTags[0] ?? "membership-lead",
    tags: input.extraTags,
    interest: input.interest ?? "",
    note: "",
  };
}
