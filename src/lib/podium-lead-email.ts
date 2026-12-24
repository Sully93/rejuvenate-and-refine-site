import {
  CLICK_ID_KEYS,
  UTM_KEYS,
  type Attribution,
} from "@/lib/attribution";

const RESEND_URL = "https://api.resend.com/emails";
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_FIELD_LENGTH = 500;

export type PodiumLead = {
  formName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  tier: string | undefined;
  consentTransactional: boolean;
  consentMarketing: boolean;
  submittedAt: string;
  attribution: Attribution;
  interest?: string;
  note?: string;
  tags?: string[];
  captchaVerified?: boolean;
};

export type LeadEmailRecipient = "podium" | "internal";

export type LeadEmailDeliveryResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      succeeded: LeadEmailRecipient[];
      failed: { recipient: LeadEmailRecipient; error: string }[];
    };

export function parseAttribution(v: unknown): Attribution {
  if (!v || typeof v !== "object") return {};
  const source = v as Record<string, unknown>;
  const out: Attribution = {};
  for (const key of [
    ...UTM_KEYS,
    ...CLICK_ID_KEYS,
    "landing_page",
    "referrer",
    "landingPage",
    "pageUrl",
  ] as const) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      out[key] = value.trim().slice(0, MAX_FIELD_LENGTH);
    }
  }
  if (!out.landing_page && out.landingPage) {
    out.landing_page = out.landingPage;
  }
  return out;
}

function oneLine(v: string) {
  return v.replace(/[\r\n]+/g, " ").trim();
}

function yesNo(v: boolean) {
  return v ? "yes" : "no";
}

export function buildPodiumLeadEmail(lead: PodiumLead) {
  const a = lead.attribution;
  const fullName = [lead.firstName, lead.lastName].filter(Boolean).join(" ");
  const tier = lead.tier ?? "n/a";
  const utm =
    a.utm_source || a.utm_campaign
      ? `${a.utm_source ?? "n/a"}/${a.utm_campaign ?? "n/a"}`
      : "n/a";

  const messageParts = [
    `Transactional SMS consent: ${yesNo(lead.consentTransactional)} (${lead.submittedAt})`,
    `Marketing SMS consent: ${yesNo(lead.consentMarketing)} (${lead.submittedAt})`,
    `Tier: ${tier}`,
    ...UTM_KEYS.map((key) => `${key}: ${a[key] ?? "n/a"}`),
    ...CLICK_ID_KEYS.map((key) => `${key}: ${a[key] ?? "n/a"}`),
    `landing_page: ${a.landing_page ?? a.landingPage ?? "n/a"}`,
    `referrer: ${a.referrer ?? "n/a"}`,
    `Page URL: ${a.pageUrl ?? "n/a"}`,
  ];
  if (lead.interest) messageParts.push(`Interest: ${lead.interest}`);
  if (lead.note) messageParts.push(`Note: ${lead.note}`);
  if (lead.tags && lead.tags.length > 0) {
    messageParts.push(`Tags: ${lead.tags.join(", ")}`);
  }
  if (typeof lead.captchaVerified === "boolean") {
    messageParts.push(`Captcha verified: ${yesNo(lead.captchaVerified)}`);
  }

  const lines = [
    `Name: ${fullName}`,
    `First Name: ${lead.firstName}`,
    `Last Name: ${lead.lastName}`,
    `Email: ${lead.email}`,
    `Phone: ${lead.phone}`,
    `Lead Source: Website - ${lead.formName} | Tier: ${tier} | UTM: ${utm}`,
    `Message: ${messageParts.join(" | ")}`,
  ];

  return {
    subject: `New Website Lead - ${lead.formName}`,
    text: lines.map(oneLine).join("\n"),
  };
}

async function sendResendEmail(opts: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  text: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: opts.from,
        to: [opts.to],
        subject: opts.subject,
        text: opts.text,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return {
        ok: false,
        error: `Resend responded ${res.status}: ${body.slice(0, 500)}`,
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

/**
 * Deliver a website lead to Podium's intake inbox and the R&R internal
 * inbox. Both recipients are required. Partial failures are reported so
 * the caller can log which inbox missed the lead.
 */
export async function sendLeadEmails(
  lead: PodiumLead,
): Promise<LeadEmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.LEAD_EMAIL_FROM;
  const podiumTo = process.env.PODIUM_LEAD_EMAIL;
  const internalTo = process.env.INTERNAL_LEAD_EMAIL;
  if (!apiKey || !from || !podiumTo || !internalTo) {
    return {
      ok: false,
      error:
        "RESEND_API_KEY, LEAD_EMAIL_FROM, PODIUM_LEAD_EMAIL or INTERNAL_LEAD_EMAIL is not configured",
      succeeded: [],
      failed: [],
    };
  }

  const { subject, text } = buildPodiumLeadEmail(lead);
  const deliveries: { recipient: LeadEmailRecipient; to: string }[] = [
    { recipient: "podium", to: podiumTo },
  ];
  if (internalTo !== podiumTo) {
    deliveries.push({ recipient: "internal", to: internalTo });
  }

  const results = await Promise.all(
    deliveries.map(async ({ recipient, to }) => {
      const result = await sendResendEmail({
        apiKey,
        from,
        to,
        subject,
        text,
      });
      return { recipient, result };
    }),
  );

  const succeeded: LeadEmailRecipient[] = [];
  const failed: { recipient: LeadEmailRecipient; error: string }[] = [];
  for (const { recipient, result } of results) {
    if (result.ok) succeeded.push(recipient);
    else failed.push({ recipient, error: result.error });
  }

  if (failed.length === 0) return { ok: true };

  return {
    ok: false,
    error: failed
      .map(({ recipient, error }) => `${recipient}: ${error}`)
      .join("; "),
    succeeded,
    failed,
  };
}
