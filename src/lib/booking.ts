// Podium hosted booking page. Every "Book Your Visit" CTA on the site opens
// this in a new tab. Single source of truth; update the URL here only.
export const PODIUM_BOOKING_URL =
  "https://booking.podium.com/medspa/019f1529-aed1-7184-91a3-f75519b7ee05";

/** Opens the Podium booking page in a new browser tab. */
export function openBooking() {
  if (typeof window === "undefined") return;
  window.open(PODIUM_BOOKING_URL, "_blank", "noopener,noreferrer");
}
