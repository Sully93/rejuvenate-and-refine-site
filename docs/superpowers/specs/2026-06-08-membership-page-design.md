# Membership Page — Design Spec

**Date:** 2026-06-08
**Route:** `/membership`
**Status:** Approved (design phase)

## Goal

Add a Membership page to the Rejuvenate & Refine Next.js site, porting the layout
and content of the standalone reference build at
`~/Downloads/membership-rr-20260608` (a Vite/React one-pager for the same
business) onto the site's established page conventions: server `page.tsx`
(metadata + JSON-LD) wrapping a `"use client"` content component, shared
Header/Footer from the root layout, the existing UI component library, design
tokens (Cormorant/Jost fonts; brass/forest/cream/linen palette), and `rem`
units throughout.

## Decisions (confirmed with user)

- **Route:** `/membership`, **added to main nav**.
- **Form wiring:** submit to the existing `/api/lead` GHL pipeline via a **new
  `membership` channel** (Option A below).
- **Calculator:** keep it **interactive** (tier toggle + months slider +
  animated count-up).
- **Content:** use the reference's exact pricing, perks, and FAQ **as-is**.

## Architecture

### Files

| File | Type | Purpose |
|---|---|---|
| `src/app/membership/page.tsx` | server | `buildMetadata({ path: "/membership" })`; `JsonLd` with `breadcrumbJsonLd` + tier `OfferCatalog`/`Service` schema; renders `<MembershipContent/>` |
| `src/app/membership/membership-content.tsx` | `"use client"` | Composes all sections; owns lifted `interestedTier` state |
| `src/app/api/lead/route.ts` | edit | Add `membership` channel (validation + GHL mapping) |
| `src/components/layout/Header.tsx` | edit | Add `{ label: "Membership", href: "/membership" }` to `navItems` after Services |
| `src/app/sitemap.ts` | edit | Add `/membership` entry |

The page is the standard pattern: `page.tsx` is a thin server shell that exports
metadata and JSON-LD and renders the client content component. All interactive
behavior (tier pre-select, calculator, join form) lives in
`membership-content.tsx` and any small child components it needs.

### Form wiring — `membership` channel (Option A)

The membership join form collects **name, email, phone, and tier**. Neither
existing `/api/lead` channel fits: `chat` drops email and forces the
`website-chat` tag; `popup` requires lastName + a consent checkbox + reCAPTCHA.

Add a third channel modeled on `handleChat`, since the route is already built to
be multi-channel via `resolveChannel`:

- **Validation:** require `firstName` (non-empty) and `phone` (`isValidPhone`).
  `email` optional but validated against `EMAIL_RE` when present. No captcha.
- **`interest`** = the chosen tier label (e.g. `"The Refine ($275)"`).
- **Tags:** primary tag `membership-lead` (becomes the GHL `tag` scalar), plus a
  per-tier tag (`membership-rejuvenate` / `membership-refine`).
- **GHL hand-off:** reuse `submitToGhl` with the email field populated (the chat
  path already sends a `lastName`/`email` shape downstream). Add a small
  `handleMembership(body)` function and a `resolveChannel` branch for
  `channel === "membership"`.

Returns `{ ok: true }` on success; existing rate limiter and error shapes apply
unchanged.

## Sections (in order)

Content is verbatim from the reference `data.js`; presentation uses site
components and tokens.

1. **Hero** — `PageHero` (`size="medium"`). Label "Med Spa Memberships ·
   Prosper, TX"; title "Membership"; subtitle = wallet lede ("Your membership
   banks 1:1 into a personal wallet each month, yours to spend on any service,
   with member pricing on top."); primary CTA "View memberships" → `#tiers`;
   secondary "Become a member" → `#join`. Hero image: `/images/space2.webp`
   (existing asset).

2. **Tiers** (`id="tiers"`) — two pricing cards built with tokens:
   - **Tier 1 — The Rejuvenate:** `$125/mo` + `$100` one-time join fee. Wallet
     chip "$125 banks into your wallet monthly". Perks (verbatim): 20% off
     skincare; 5% off services; $1.50 off per unit TOX; 1 complimentary Mini
     Peel each quarter.
   - **Tier 2 — The Refine** (featured, "Most Popular" badge): `$275/mo` +
     `$250` join fee. Wallet chip "$275 banks…". Perks: 20% off skincare; 10%
     off services; $3.00 off per TOX unit; 1 Mini Peel monthly; welcome
     treatment (Photofacial $500 value or $400 Sylfirm X credit); wallet credits
     toward interest-free package plans.
   - Each card's "Become a Member" button sets `interestedTier` (lifted state)
     and smooth-scrolls to `#join` using the site's Lenis hook.
   - Section intro via `SectionHeading` (label "Two ways to belong", title
     "Choose your membership", subtitle from reference).

3. **Calculator** (`id="calcSection"`) — interactive: tier toggle (Rejuvenate /
   Refine), months slider (1–12), large animated count-up of `price × months`.
   Ported to `motion/react` with a `prefers-reduced-motion: reduce` guard that
   skips the animation and shows the final figure. Copy: "See your wallet grow /
   Credits never expire while you are a member."

4. **Steps** — three numbered cards (01 Join / 02 Bank / 03 Spend) with the
   reference copy, under `SectionHeading` (label "Simple by design", title "How
   your wallet works").

5. **Upgrade path** — "Grow into your glow" band with the forest accent and the
   reference paragraph (12-month term, $150 join-fee difference, perks activate
   immediately, original end date stays). Simple centered band or
   `feature-image-split`.

6. **Join form** (`id="join"`) — fields: full name, email, phone, "I am
   interested in" select (The Rejuvenate ($125) / The Refine ($275) / Not sure
   yet), bound to lifted `interestedTier`. Submits to `/api/lead` with
   `channel: "membership"`. Inline validation (name required; email or phone
   required). Success state ("Thank you…"). Fallback CTA: "Call or text to join"
   using `tel:`/`sms:` to `SITE.telephone.e164`.

7. **FAQ** — site `faq-accordion` fed the 5 membership FAQs verbatim from the
   reference.

8. **Fine print** — terms paragraph (12-month commitment, non-transferable
   credits, Mini Peel expiry, provider discretion) in muted small text.

### Dropped from the reference

- Standalone `Hero` and `Footer` (site versions come from the root layout).
- Web3Forms wiring and `config.js` (replaced by `/api/lead` + `SITE.telephone`).

## SEO / metadata

- `buildMetadata`: title e.g. "Med Spa Memberships in Prosper, TX | Rejuvenate &
  Refine"; description summarizing the wallet model + two tiers; `path:
  "/membership"`.
- JSON-LD: `breadcrumbJsonLd([Home, Membership])` plus an `OfferCatalog` (or two
  `Offer`/`Service` nodes) describing the two tiers and prices.
- Add `/membership` to `sitemap.ts`.

## Non-goals

- No payment/checkout integration (form is lead-capture only).
- No CMS — content lives in the component/module like the reference's `data.js`.
- No changes to existing pages beyond the nav link and sitemap entry.

## Testing / verification

- Type-check / lint pass (`tsc`, project lint).
- Manual: page renders at `/membership`; nav link present and active-state
  correct; tier "Become a Member" pre-selects the matching select option and
  scrolls to the form; calculator updates and respects reduced-motion; form
  submits to `/api/lead` (mock/inspect the `membership` channel payload) and
  shows success; reduced-motion and keyboard/focus paths work.
