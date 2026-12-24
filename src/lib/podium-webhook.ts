import type { Attribution } from "@/lib/attribution";
import type { PodiumLead } from "@/lib/podium-lead-email";

const WEBHOOK_TIMEOUT_MS = 5_000;

export type PodiumWebhookPayload = {
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  form_name: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  gclid: string;
  fbclid: string;
  landing_page: string;
  referrer: string;
  submitted_at: string;
};

function valueOrEmpty(v: string | undefined) {
  return v?.trim() ?? "";
}

export function buildPodiumWebhookPayload(
  lead: PodiumLead,
): PodiumWebhookPayload {
  const a: Attribution = lead.attribution;
  const name = [lead.firstName, lead.lastName].filter(Boolean).join(" ");
  const service = lead.interest || lead.tier || lead.formName;
  const messageParts = [
    lead.note,
    lead.interest ? `Interest: ${lead.interest}` : "",
    lead.tier ? `Tier: ${lead.tier}` : "",
  ].filter(Boolean);

  return {
    name,
    first_name: lead.firstName,
    last_name: lead.lastName,
    email: lead.email,
    phone: lead.phone,
    service,
    message: messageParts.join(" | "),
    form_name: lead.formName,
    utm_source: valueOrEmpty(a.utm_source),
    utm_medium: valueOrEmpty(a.utm_medium),
    utm_campaign: valueOrEmpty(a.utm_campaign),
    utm_content: valueOrEmpty(a.utm_content),
    utm_term: valueOrEmpty(a.utm_term),
    gclid: valueOrEmpty(a.gclid),
    fbclid: valueOrEmpty(a.fbclid),
    landing_page: valueOrEmpty(a.landing_page ?? a.landingPage),
    referrer: valueOrEmpty(a.referrer),
    submitted_at: lead.submittedAt,
  };
}

/**
 * Optional Podium webhook forward. Missing URL or request errors are
 * logged and never fail the visitor's form submission.
 */
export async function forwardLeadToPodiumWebhook(lead: PodiumLead) {
  const url = process.env.PODIUM_WEBHOOK_URL?.trim();
  if (!url) return;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    console.error("[/api/lead] PODIUM_WEBHOOK_URL is not a valid URL");
    return;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    console.error("[/api/lead] PODIUM_WEBHOOK_URL must be an http(s) URL");
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

  try {
    const res = await fetch(parsed, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPodiumWebhookPayload(lead)),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(
        "[/api/lead] Podium webhook failed:",
        `status ${res.status}: ${body.slice(0, 500)}`,
      );
    }
  } catch (err) {
    console.error(
      "[/api/lead] Podium webhook request failed:",
      err instanceof Error ? err.message : String(err),
    );
  } finally {
    clearTimeout(timeout);
  }
}
