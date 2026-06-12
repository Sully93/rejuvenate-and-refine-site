# PicoLO Technology Branding — Design

**Date:** 2026-06-12
**Status:** Approved pending user review

## Goal

Patients are already name-dropping the "PICO laser" in Google reviews, but the site never names the machine. Feature the PicoLO picosecond laser (by Laseroptek) — with a photo of the machine and "we use the PicoLO" messaging — on the two services that use it, plus the services overview page. This helps patients searching for PicoLO by name find Rejuvenate & Refine.

## Copy rule

No em dashes anywhere in customer-facing copy. Use a comma, a period, or restructure the sentence instead. (Site-wide rule from Andreea; also recorded in CLAUDE.md.)

**Companion cleanup (approved 2026-06-12):** sweep ALL existing customer-facing copy in `src/` and replace every em dash with a comma, period, or rewording, context-dependent. Em dashes in code comments and non-visible strings (e.g. internal notes) may stay. Done as its own commit alongside the PicoLO work.

## Naming

Customer-facing copy uses **"PicoLO"** — the manufacturer's spelling, visible on the device itself ("PicoLO" body branding, "PREMIUM" on the arm). First mention on each page: "the PicoLO picosecond laser".

## Scope

1. **Laser Tattoo Removal page** (`/services/laser-tattoo-removal`) — new "Our Technology" section
2. **Laser Skin Rejuvenation page** (`/services/laser-skin-rejuvenation`) — new "Our Technology" section
3. **Services overview page** (`/services`) — PicoLO photo + mention on the two relevant cards
4. **SEO descriptions** for both service pages name the PicoLO

Out of scope: homepage, blog, other service pages (the section is built to be reusable if other devices get featured later, e.g. the Candela).

## Design

### 1. Reusable "Our Technology" section on service detail pages

- Extend `ServiceData` (`src/lib/service-types.ts`) with an optional `technology` block:
  - `eyebrow` label (default "Our Technology")
  - `heading` (e.g. "Powered by the PicoLO picosecond laser")
  - `paragraphs: string[]` (1–2 short paragraphs)
  - `image` + `imageAlt`
  - `facts: { label: string; micro: string }[]` (2–3 quick facts)
- Render in `ServiceDetailPage` (`src/components/ServiceDetailPage.tsx`) **after the "What it does" section, before "What it treats"** (user picked this placement — Option A — over an in-intro photo or hero treatment).
- Layout: two columns on desktop (photo one side, text the other), stacked on mobile. Uses existing design tokens (linen/cream alternation, serif section heading, forest accents). Pages without a `technology` block render exactly as today.

### 2. Per-page content

**Laser Tattoo Removal** — photo: angled machine shot. Story: picosecond pulses (trillionths of a second) shatter ink into far finer particles than older nanosecond lasers, so the body clears it faster; effective across ink colors; less heat means lower risk of scarring. Facts: ultra-short picosecond pulses / all ink colors / less heat, easier sessions.

**Laser Skin Rejuvenation** — photo: front machine shot (variety between pages). Story: the same picosecond technology, used gently, breaks up sun damage and uneven pigment with minimal redness and virtually no downtime — consistent with what patients say in reviews ("minimal redness and my skin feels so fresh"). Facts: pigment & sun damage / minimal redness / no-downtime protocols.

Final copy is drafted at implementation in the site's existing voice (honest, no-hype) and shown to the user.

### 3. Services overview page

In `src/app/services/services-content.tsx`:
- **Tattoo Removal card**: mention PicoLO in the description ("PicoLO picosecond laser technology that removes any ink color.").
- **Laser Skin Rejuvenation card**: add a PicoLO mention to the description.
- **No photo on the overview page** (decided 2026-06-12 during implementation): the overview renders an image only on each section's first "featured" card, and the user chose to keep Laser Hair Removal (Candela photo) as the laser section's lead. The PicoLO photos appear on the two service detail pages only.

### 4. SEO

In `src/lib/seo.ts`, update the meta descriptions for `laser-tattoo-removal` and `laser-skin-rejuvenation` to include "PicoLO", staying within ~155 characters.

## Assets

User provided two manufacturer-quality photos (2122×3181, ~1.1–1.2 MB each):
- `public/images/12348.webp` — angled view → optimize & rename to `picolo.webp`
- `public/images/12314.webp` — front view → optimize & rename to `picolo-front.webp`

Resize to ~1200px on the long edge and recompress (target well under 200 KB each), matching how other site images are handled. Remove the originals after conversion.

## Error handling / edge cases

- `technology` is optional — all other service pages are untouched and must render identically (visual regression check on one unaffected page, e.g. laser hair removal).
- Images are static assets served via Next.js; alt text describes the machine for screen readers.

## Testing

- Build passes (`next build`), all service pages render.
- Both pages show the section with correct photo, heading, facts; placement is after intro, before "What it treats".
- Overview page shows the PicoLO image on the Tattoo Removal card.
- Mobile layout: photo stacks above/below text without overflow.
- Meta descriptions contain "PicoLO" and stay ≤155 chars.
