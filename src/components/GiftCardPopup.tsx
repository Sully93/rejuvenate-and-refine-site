"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

/**
 * GiftCardPopup: Mother's Month Gift Card promotion modal for Rejuvenate & Refine.
 *
 * Layouts:
 *  - Desktop (md+): photo on the right, form on the left, ribbon overlapping
 *    the top-left corner.
 *  - Mobile: photo as a banner on top, form below, ribbon overlapping top-left.
 *
 * Behavior:
 *  - Appears 5 seconds after page load.
 *  - Suppressed for 7 days after dismiss or successful submit (sessionStorage).
 *  - On submit, opens user's mail client with a pre-filled lead email to R&R.
 *
 * Brand:
 *  - Cream (#FDFBF7), Espresso (#3D3530), Gold (#B08D57), Blush (#F0E6D8).
 *  - Cormorant Garamond for editorial display; the "&" in "Rejuvenate & Refine"
 *    is always Cormorant Garamond Italic.
 *  - No em or en dashes in copy.
 *
 * Assets needed in /public:
 *  - /images/popup/photo.jpg
 *  - /images/popup/ribbon.png
 */

const STORAGE_KEY = "rr_giftcard_popup_dismissed_at";
const SUPPRESS_DAYS = 7;
const DELAY_MS = 5000;
const LEAD_INBOX = "info@rejuvenateandrefine.com"; // change to your monitored inbox

type FormState = {
  firstName: string;
  lastName: string;
  phone: string;
  birthdate: string;
  email: string;
  details: string;
};

const initialForm: FormState = {
  firstName: "",
  lastName: "",
  phone: "",
  birthdate: "",
  email: "",
  details: "",
};

const Ampersand = () => (
  <span
    className="italic"
    style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 400 }}
  >
    &
  </span>
);

export default function GiftCardPopup() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);

  useEffect(() => {
    const dismissedAt = Number(sessionStorage.getItem(STORAGE_KEY) || 0);
    const suppressMs = SUPPRESS_DAYS * 24 * 60 * 60 * 1000;
    if (dismissedAt && Date.now() - dismissedAt < suppressMs) return;

    const t = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  const handleClose = () => {
    sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const isValid =
    form.firstName.trim() &&
    form.lastName.trim() &&
    form.phone.trim() &&
    form.birthdate.trim() &&
    /^\S+@\S+\.\S+$/.test(form.email) &&
    form.details.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const subject = "Mother's Month Gift Card Inquiry";
    const body = [
      "New gift card lead from the website popup.",
      "",
      `Name: ${form.firstName} ${form.lastName}`,
      `Phone: ${form.phone}`,
      `Birthdate: ${form.birthdate}`,
      `Email: ${form.email}`,
      `Details / Type of Gift Card: ${form.details}`,
    ].join("\n");

    window.location.href = `mailto:${LEAD_INBOX}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;

    sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
    setOpen(false);
    setForm(initialForm);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rr-giftcard-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close gift card offer"
        onClick={handleClose}
        className="absolute inset-0 bg-[#3D3530]/65 backdrop-blur-sm"
      />

      {/* Modal shell — non-scrolling wrapper so the close button stays anchored */}
      <div
        className="relative z-10 w-full max-w-[920px] max-h-[94vh] rounded-2xl bg-[#FDFBF7] shadow-2xl"
        style={{ fontFamily: "'Jost', sans-serif" }}
      >
        {/* Close button — sibling of the scrolling region, never scrolls out of view */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-30 grid h-9 w-9 place-items-center rounded-full bg-[#3D3530]/80 text-[#FDFBF7] transition hover:bg-[#3D3530] sm:right-4 sm:top-4"
        >
          <X className="h-4 w-4" strokeWidth={2.25} />
        </button>

        {/* Scrollable content region */}
        <div
          data-lenis-prevent
          className="max-h-[94vh] overflow-y-auto overscroll-contain rounded-2xl"
        >
        {/* Two-column layout (desktop) / stacked (mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr]">
          {/* ===== FORM COLUMN ===== */}
          <div className="order-2 px-6 pt-6 pb-7 sm:px-10 sm:pt-12 sm:pb-10 md:order-1">
            <div className="mt-6 sm:mt-2">
              <h2
                id="rr-giftcard-title"
                aria-label="Gift Card with extra love"
                className="text-[44px] leading-[1.05] text-[#3D3530] sm:text-[58px]"
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 500,
                }}
              >
                <span className="relative inline-block">
                  Gift Card
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#3D3530]"
                  />
                </span>
                <br />
                <span className="italic" style={{ fontWeight: 400 }}>
                  with extra love
                </span>
              </h2>
              <p className="mt-3 text-[10.5px] tracking-[0.42em] uppercase text-[#B08D57]">
                Mother&rsquo;s Month Special
              </p>
              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-[#3D3530]/75">
                Buy a Rejuvenate &amp; Refine gift card for Mom and get a bonus
                beauty credit on us.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  placeholder="First Name*"
                  value={form.firstName}
                  onChange={(v) => update("firstName", v)}
                  autoComplete="given-name"
                  required
                />
                <Field
                  placeholder="Last Name*"
                  value={form.lastName}
                  onChange={(v) => update("lastName", v)}
                  autoComplete="family-name"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  placeholder="Phone Number*"
                  type="tel"
                  value={form.phone}
                  onChange={(v) => update("phone", v)}
                  autoComplete="tel"
                  required
                />
                <Field
                  placeholder="Birthdate*"
                  value={form.birthdate}
                  onChange={(v) => update("birthdate", v)}
                  onFocus={(e) => (e.currentTarget.type = "date")}
                  onBlur={(e) => {
                    if (!e.currentTarget.value) e.currentTarget.type = "text";
                  }}
                  required
                />
              </div>
              <Field
                placeholder="Email Address*"
                type="email"
                value={form.email}
                onChange={(v) => update("email", v)}
                autoComplete="email"
                required
              />
              <select
                value={form.details}
                onChange={(e) => update("details", e.target.value)}
                required
                aria-label="Type of Gift Card"
                className={`w-full appearance-none rounded-md border border-[#3D3530]/15 bg-[#F0E6D8]/50 px-3.5 py-2.5 pr-9 text-[13px] italic outline-none transition focus:border-[#B08D57] focus:bg-[#FDFBF7] focus:ring-2 focus:ring-[#B08D57]/25 ${
                  form.details ? "text-[#3D3530]" : "text-[#3D3530]/55"
                }`}
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  backgroundImage:
                    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%233D3530'><path d='M4.5 6.5L8 10l3.5-3.5z'/></svg>\")",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 0.75rem center",
                  backgroundSize: "0.75rem",
                }}
              >
                <option value="" disabled>
                  Type of Gift Card*
                </option>
                <option value="$300 / $375 total value ($75 bonus credit)">
                  $300 / $375 total value ($75 bonus credit)
                </option>
                <option value="$500 / $600 total value ($125 bonus credit)">
                  $500 / $600 total value ($125 bonus credit)
                </option>
                <option value="$750 / $900 total value ($150 bonus credit)">
                  $750 / $900 total value ($150 bonus credit)
                </option>
                <option value="$1000 / $1250 total value ($250 bonus credit)">
                  $1000 / $1250 total value ($250 bonus credit)
                </option>
              </select>

              <button
                type="submit"
                disabled={!isValid}
                className="mt-2 w-full rounded-full border border-[#B08D57] bg-[#B08D57] py-3 text-[12px] tracking-[0.24em] uppercase text-[#FDFBF7] transition hover:bg-[#3D3530] hover:border-[#3D3530] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#B08D57] disabled:hover:border-[#B08D57]"
              >
                Claim Offer Now
              </button>

              <p className="pt-1 text-center text-[10px] text-[#3D3530]/55">
                Read our{" "}
                <a href="/terms" className="underline hover:text-[#B08D57]">
                  Terms <Ampersand /> Conditions
                </a>
                .
              </p>
            </form>

            <p className="mt-5 text-center text-[12px] italic text-[#3D3530]/75">
              or you can call us directly at
              <br />
              <a
                href="tel:+14693970434"
                className="not-italic font-medium tracking-[0.08em] text-[#3D3530] hover:text-[#B08D57]"
              >
                (469) 397-0434
              </a>
            </p>
          </div>

          {/* ===== PHOTO COLUMN ===== */}
          <div className="order-1 relative md:order-2">
            <div className="relative h-44 w-full overflow-hidden rounded-t-2xl sm:h-56 md:h-full md:rounded-l-none md:rounded-r-2xl">
              <img
                src="/images/laser.webp"
                alt="A Rejuvenate and Refine clinician performing a laser treatment"
                className="h-full w-full object-cover object-[30%_center]"
                loading="eager"
                decoding="async"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden md:block"
                style={{
                  background:
                    "linear-gradient(to right, rgba(253,251,247,0.18) 0%, rgba(253,251,247,0) 18%)",
                }}
              />
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------- helpers --------------------- */

type FieldProps = {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
};

function Field({
  placeholder,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
  onFocus,
  onBlur,
}: FieldProps) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      required={required}
      autoComplete={autoComplete}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      className="w-full rounded-md border border-[#3D3530]/15 bg-[#F0E6D8]/50 px-3.5 py-2.5 text-[13px] italic text-[#3D3530] placeholder:text-[#3D3530]/55 outline-none transition focus:border-[#B08D57] focus:bg-[#FDFBF7] focus:ring-2 focus:ring-[#B08D57]/25"
      style={{ fontFamily: "'Cormorant Garamond', serif" }}
    />
  );
}

