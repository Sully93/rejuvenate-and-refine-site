// Podium hosted booking page. Every "Book Your Visit" CTA on the site opens
// this in a new tab. Single source of truth; update the URL here only.
export const PODIUM_BOOKING_URL =
  "https://booking.podium.com/medspa/019f1529-aed1-7184-91a3-f75519b7ee05";

/** Opens the Podium booking page in a new browser tab. */
export function openBooking() {
  if (typeof window === "undefined") return;
  window.open(PODIUM_BOOKING_URL, "_blank", "noopener,noreferrer");
}

const DEFAULT_AESCAPE_BOOKING_HREF = "tel:+14693970434";

function isAllowedBookingHref(value: string) {
  return /^(https?:\/\/|tel:)/i.test(value);
}

/**
 * Aescape booking CTA. Uses NEXT_PUBLIC_AESCAPE_BOOKING_URL when it is a
 * safe http(s) or tel URL; otherwise falls back to the current call link.
 */
export function getAescapeBookingCta(): { label: string; href: string } {
  const override = process.env.NEXT_PUBLIC_AESCAPE_BOOKING_URL?.trim() ?? "";
  if (override && isAllowedBookingHref(override)) {
    const isPhone = override.toLowerCase().startsWith("tel:");
    return {
      label: isPhone ? "Call to book" : "Book Aescape",
      href: override,
    };
  }
  return { label: "Call to book", href: DEFAULT_AESCAPE_BOOKING_HREF };
}
