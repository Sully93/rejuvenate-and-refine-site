import { UTM_KEYS, type Attribution } from "@/lib/attribution";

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
};

export function parseAttribution(v: unknown): Attribution {
  if (!v || typeof v !== "object") return {};
  const source = v as Record<string, unknown>;
  const out: Attribution = {};
  for (const key of [...UTM_KEYS, "landingPage", "pageUrl"] as const) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      out[key] = value.trim().slice(0, MAX_FIELD_LENGTH);
    }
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
    `Landing page: ${a.landingPage ?? "n/a"}`,
    `Page URL: ${a.pageUrl ?? "n/a"}`,
  ];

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

export async function sendPodiumLeadEmail(
  lead: PodiumLead,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.LEAD_EMAIL_FROM;
  const to = process.env.PODIUM_LEAD_EMAIL;
  if (!apiKey || !from || !to) {
    return {
      ok: false,
      error: "RESEND_API_KEY, LEAD_EMAIL_FROM or PODIUM_LEAD_EMAIL is not configured",
    };
  }

  const { subject, text } = buildPodiumLeadEmail(lead);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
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
