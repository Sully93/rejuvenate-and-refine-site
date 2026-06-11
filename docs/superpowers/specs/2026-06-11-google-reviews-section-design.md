# Google Reviews section (home page) — design

Status: approved (2026-06-11)
Branch: `feat/membership-page`

## Goal

Add a live Google Reviews section to the home page, directly **below** the
existing "What our patients say" before/after testimonial slider. The existing
slider stays untouched; the Google reviews are a second, complementary
social-proof block.

Reviews are fetched server-side from the Google **Places API (Place Details)**,
cached for 24h, and rendered in the site's own brass/cream design — not an
external widget. A committed snapshot guarantees the section never disappears
if Google's API hiccups.

## User-facing layout

Two stacked blocks inside one `<section className="bg-cream">`:

1. **Rating summary header**
   - Google "G" mark
   - Overall rating number (e.g. `4.9`) + a 5-star glyph row
   - "based on N Google reviews" (N = `userRatingCount`)
   - "Read all reviews on Google →" button linking to the clinic's Google
     profile (the public review URL, not the API).

2. **Marquee strip** — an auto-scrolling horizontal row of review cards.
   - Each card: author display name, avatar (Google photo if present, else a
     monogram initial on a brass chip), star rating, review text, relative
     time ("2 weeks ago"), small Google badge.
   - **Auto-scrolls** continuously; **pauses on hover**.
   - **`prefers-reduced-motion`**: no animation — cards render as a static,
     horizontally scrollable row.

## Data flow

```
Google Places API (Place Details)
  → server fetch (fields: rating, userRatingCount, reviews)
  → filter to 4–5 star reviews only
  → render summary header + marquee
  → on failure (or no key), fall back to committed snapshot
```

- **Fetch**: server-side only, via Next's `fetch` with
  `next: { revalidate: 86400 }` (24h). Real visitors never trigger a Google
  call; Next's data cache serves them, and the data rebuilds in the background
  once daily. ~30 calls/month → comfortably inside the free tier ($0).
- **Stale-while-revalidate**: because the successful response is held in Next's
  data cache, a *failed* background revalidation transparently keeps serving the
  last good cached data — the section does not flicker or empty out on a
  transient hiccup.
- **Secrets**: `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID` read from
  `.env.local`. **Server-only** — NOT `NEXT_PUBLIC_`, so the key never reaches
  the browser. The component that fetches must be a Server Component (or a
  route/server util), keeping the key off the client.
- **Quality filter**: only reviews with `rating >= 4` are shown, so a stray low
  rating never lands on the homepage. (Google returns at most 5 reviews and we
  cannot choose which 5; the filter is applied to whatever it returns.)

## Robustness / fallback

The fallback is a **committed static snapshot**, not a runtime-rewritten file.
This app deploys to a read-only serverless filesystem (Vercel-style), where a
runtime `fs.writeFile` would silently fail — so we do **not** attempt to rewrite
the snapshot on each successful fetch. Freshness comes from the live fetch +
Next's data cache; the snapshot is purely a safety net.

- `reviews-snapshot.json` is committed to the repo as last-known-good data
  (shape: `{ rating, userRatingCount, fetchedAt, reviews: [...] }`). Seeded once
  from a real successful response during implementation.
- **Live path**: a successful fetch renders fresh data (and Next caches it for
  24h, with stale-while-revalidate covering transient failures).
- **Fallback path**: if the fetch errors, returns no usable data, or no API key
  is configured (e.g. local dev), the section renders the committed snapshot so
  social proof never vanishes.
- **Empty path**: if neither live data nor a snapshot yields any 4★+ reviews,
  the section renders `null` (hidden) rather than an empty shell.
- **Optional, future**: a `scripts/refresh-reviews` Node script (run manually or
  in CI, where the filesystem *is* writable) can regenerate the committed
  snapshot. Out of scope for the initial build — listed so the manual-refresh
  path is explicit.

## Files

```
src/lib/services/google-reviews.ts          fetch + normalize + snapshot fallback; types
src/lib/services/reviews-snapshot.json      committed last-known-good data
src/components/ui/google-reviews.tsx        marquee + rating-summary UI (design-system styled)
.env.local                                  + GOOGLE_PLACES_API_KEY, GOOGLE_PLACE_ID (not committed)
src/app/page.tsx                            render <GoogleReviews /> below testimonial section
```

Note: `src/app/page.tsx` is currently a Client Component (`"use client"`). The
Google reviews fetch must run server-side. The implementation plan resolves how
— most likely a small Server Component (`google-reviews.tsx` server wrapper that
does the fetch and passes plain data to a `"use client"` marquee child), so the
secret key never reaches the browser and the homepage's client interactivity is
unaffected.

## Design-system constraints

- All spacing/sizing in `rem`; tracking via token utilities (`tracking-wider`
  etc.), never arbitrary `tracking-[...]`. Per CLAUDE.md.
- Colors from existing tokens: `bg-cream`, `text-warm-dark`, `brass` accents,
  `border-border`. Star glyphs in brass.
- Section heading uses the existing `SectionHeading` component for consistency
  with neighbouring sections.
- Marquee animation duration/easing via existing motion tokens where available;
  respect `prefers-reduced-motion`.

## Setup required (operational, outside the code)

1. Google Cloud project → enable **Places API** → create an API key →
   **restrict** it (API restriction: Places API; ideally also referrer/IP
   restriction). Billing must be enabled on the project.
2. Obtain the clinic's **Place ID** for "Rejuvenate & Refine, Prosper TX"
   (via Google's Place ID Finder, or looked up during implementation).
3. Add both values to `.env.local`.

## Out of scope

- Writing/replying to reviews.
- Showing more than Google's 5-review cap (the API does not provide more).
- Replacing or modifying the existing before/after testimonial slider.
- Any third-party review widget or external script.
