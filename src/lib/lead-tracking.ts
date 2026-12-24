type LeadChannel = "popup" | "membership" | "chat";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Fire standard lead conversion events after a successful /api/lead
 * submission. No-ops when GA4 or Meta Pixel is not loaded.
 */
export function trackLeadConversion(channel: LeadChannel) {
  if (typeof window === "undefined") return;

  try {
    window.gtag?.("event", "generate_lead", {
      event_category: "lead",
      event_label: channel,
    });
  } catch (err) {
    console.error("[lead-tracking] GA4 generate_lead failed:", err);
  }

  try {
    window.fbq?.("track", "Lead", { content_name: channel });
  } catch (err) {
    console.error("[lead-tracking] Meta Pixel Lead failed:", err);
  }
}
