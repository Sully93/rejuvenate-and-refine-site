# Site-wide CTA cleanup — design

Status: approved (2026-05-14)
Branch: `andreea/photos-copy`

## Context

This is **sub-project B** of the rejuvenateandrefine.com redesign. The full
redesign request (9 items) was decomposed into six sub-projects:

- **A** — Service page rewrite (outcome H1s, Before/After galleries, credentials)
- **B** — Site-wide CTA cleanup ← *this spec*
- **C** — Sticky booking button
- **D** — Cookie consent banner
- **E** — GoHighLevel lead capture (popup + chatbot + `/api/lead` webhook)
- **F** — GHL SMS workflow (dashboard config, advisory only)

Agreed sequencing: **B → C → A → D → E → F** ("quick wins first").

## Goal

Every primary call-to-action that triggers booking reads **"Book Your Visit"**.
The "See What's Possible" wording is retired. This is a **label-only** change —
no behavior changes. Every CTA in scope already opens the Boulevard booking
widget (`window.blvd?.openBookingWidget()`), either directly or via the
`#book-now` href convention that `FeatureImageSplit` / `PageHero` /
`FeatureClinicList` already intercept.

## Decisions made during brainstorming

1. **Home hero** — relabel "See What's Possible" → "Book Your Visit". Keep the
   button and its booking action. The secondary "Explore Services" button stays
   exactly as-is (two buttons in the hero).
2. **Scope** — standardize the four primary booking-CTA label variants only.
   Secondary / navigational buttons are explicitly left alone.
3. **Contact page hero** — remove its button row entirely (both the primary
   booking button and the "Call us" secondary). Decided during implementation
   review: the contact page already carries phone/email/map in the body, a
   full `FeatureImageSplit` booking CTA at the foot of the page, and the
   persistent header button — so the hero buttons were redundant. `PageHero`
   already treats all button props as optional, so this is a clean prop
   removal.

## Changes

All four label variants below become the string **"Book Your Visit"**.

| From | Location(s) |
| --- | --- |
| "See What's Possible" | `src/app/page.tsx` — home hero button (the one with `onClick={() => window.blvd?.openBookingWidget()}`, around line 411). |
| "Start here" (×10) | `buttonPrimary.label` passed to `FeatureImageSplit` on: `src/app/page.tsx`, `src/app/about/page.tsx`, `src/app/services/page.tsx`, `src/app/contact/page.tsx`, `src/app/blog/page.tsx`, `src/app/blog/dark-spots-melasma-truth/page.tsx`, `src/app/blog/scale-worst-way-measure-body/page.tsx`, `src/app/blog/your-face-doesnt-age-evenly/page.tsx`, `src/app/blog/what-starts-declining-in-your-30s/page.tsx`, and `src/components/ServiceDetailPage.tsx`. |
| "Book a consultation" | `src/app/contact/page.tsx` — `PageHero` `primaryButtonText`. |
| "Schedule a visit" | `src/app/page.tsx` — `FeatureClinicList` `linkText` ("A space designed for you" section). |

Additionally, `src/app/contact/page.tsx` — remove the `primaryButtonText`,
`primaryButtonHref`, `secondaryButtonText`, and `secondaryButtonHref` props
from the `PageHero` (see decision 3 above).

Line numbers are from the 2026-05-14 state of the branch and may drift; match
on the label string when implementing.

## Explicitly NOT changed

- **"Call us"** — phone link (`tel:`), a different action.
- **"Explore Services"** — navigation to `/services`.
- **"Learn More →"** — `ServiceCard` navigation link.
- **Team-member-card circular CTA** — navigation link.
- **`src/app/button-test/page.tsx`** — dev-only sandbox ("Book Now" labels there).
- **Header & `BookingForm`** — already say "Book Your Visit".

## Implementation choice (for the plan to decide)

After this change, the literal string "Book Your Visit" appears ~16× across the
codebase (Header desktop + mobile, BookingForm, plus the ~13 sites above).

**Recommendation:** extract a shared `BOOK_CTA_LABEL = "Book Your Visit"`
constant (e.g. in `src/lib/constants.ts` or `src/lib/utils.ts`) and reference it
everywhere, so a future rename is a one-line edit. The plan may instead choose
inline strings if that fits the existing codebase conventions better — this is
not a blocking decision.

## Out of scope

- Any change to CTA *behavior*, styling, placement, or the booking widget.
- The sticky booking button (sub-project C).
- Secondary-button wording consistency (considered and declined — option B in
  brainstorming).

## Verification

- `npm run typecheck` clean.
- Visual pass: home, about, services, contact, blog index, one blog post, one
  service detail page — every primary booking button reads "Book Your Visit";
  "Explore Services" and "Call us" unchanged.
