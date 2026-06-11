# Aescape robotic massage — homepage feature + Services spotlight

Status: approved-pending-review (2026-06-11)
Branch: `feat/membership-page`

## Goal

Add the Aescape AI-powered robotic massage table to the site, positioned as a
**cutting-edge, first-in-North-Texas** flagship amenity. It must be **more
visible** than an ordinary service: a dedicated section on the **homepage**, a
**spotlight band** at the top of the `/services` page, and its own **detail
page** at `/services/aescape`.

Aescape is robotic, app-driven bodywork (15–60 min, user-set pressure / muscle
zones / music). Booking at R&R is **call/contact only** (no online booking),
and **no pricing** is shown.

## Decisions (from brainstorm)

| Decision | Choice |
|---|---|
| Placement | Homepage feature **+** Services spotlight **+** detail page (option B) |
| Positioning | Cutting-edge, first-in-area ("first AI robotic massage in North Texas") |
| Layout | Editorial image/text split, light (reuse `FeatureImageSplit`) |
| CTA | "Call to book" → `tel:+14693970434` (no Boulevard, no online booking) |
| Pricing | None shown |

## Components & files

```
src/components/ui/feature-image-split.tsx   + optional `eyebrow` prop (default "Reserve Your Visit")
src/lib/services/aescape.tsx                 NEW — `aescape: ServiceData` (detail-page content)
src/lib/services/index.ts                    register `aescape` in allServices
src/lib/service-types.ts                     + optional `ctaPrimary?: {label,href}` on ServiceData
src/components/ServiceDetailPage.tsx         use data.ctaPrimary when set (else current Boulevard CTA)
src/app/page.tsx                             render Aescape FeatureImageSplit section
src/app/services/services-content.tsx        Aescape spotlight band at top (above the 3 categories)
src/lib/seo.ts                               optional SERVICE_SEO["aescape"] entry
public/images/aescape.*                      NEW image (see Open dependency)
```

### 1. Homepage section
A `FeatureImageSplit` instance wrapped in a **`bg-linen`** band (it lands
between two `bg-cream` sections — "What we offer" and the Dr. Robledo card — so
linen gives clean separation), inserted **between "What we offer" and the Dr.
Robledo card** (high enough to read as a flagship, without sitting above the
hero/core-services). Easily moved if the spot feels wrong.
- `eyebrow`: "The first AI robotic massage in North Texas"
- `title`: e.g. "Meet Aescape." (final copy in plan)
- `description`: short — what it is + the personalize/recover hook, no prices
- `buttonPrimary`: { label: "Call to book", href: "tel:+14693970434" }
- `buttonSecondary`: { label: "Learn more", href: "/services/aescape" }
- `imageSrc`: the Aescape photo; `imageAlt`: descriptive

### 2. `FeatureImageSplit` change
Add optional `eyebrow?: string` defaulting to the current hardcoded
"Reserve Your Visit", so existing usages (homepage booking CTA) are unchanged.
The image stays on the right (no layout change needed for "light split").

### 3. Services spotlight band
At the top of `services-content.tsx`, after the page intro and **above** the
three category sections, render an Aescape feature band (same
`FeatureImageSplit`, eyebrow "Now in Prosper · A first for North Texas",
primary "Call to book", secondary "Learn more" → detail page). This is the
"spotlight" tier from the placement choice — seen by everyone browsing services,
visually ahead of the normal category cards.

### 4. Detail page (`/services/aescape`)
Reuse the existing `ServiceData` → `ServiceDetailPage` pipeline (auto-routed via
`[slug]`, auto-added to sitemap and `generateStaticParams` through
`allServices`). Author a full `aescape: ServiceData` with realistic content:
what it is, how it works (scan → customize → recover), benefits (consistency,
on-demand, personalized pressure, recovery), treatment details (duration 15–60
min, fully clothed, app-controlled), best-for / not-for, FAQs, why-choose.
Icons reuse the existing inline-SVG pattern from `wellness.tsx`.

**CTA override:** add optional `ctaPrimary?: { label: string; href: string }`
to `ServiceData`. `ServiceDetailPage` uses it for the bottom CTA's primary
button when present; otherwise it keeps today's "Book Your Visit" → `#book-now`
Boulevard behavior. Aescape sets
`ctaPrimary: { label: "Call to book", href: "tel:+14693970434" }`, so the detail
page never routes to Boulevard. The existing "Call us" secondary stays.

## SEO / structured data

The detail page emits `medicalProcedureJsonLd`, `faqPageJsonLd`, and breadcrumb
JSON-LD like every other service (acceptable — it's a treatment offered at the
med spa). Optionally add `SERVICE_SEO["aescape"]` with a tailored title/meta;
falls back to `h1`/`subtitle` if omitted.

## Out of scope

- Online/real-time booking (Aescape app or Boulevard integration) — call only.
- Pricing tables or "starting at" lines.
- A top-level nav link (placement option C was declined).
- Changing the image-split layout direction or other services' content.

## Open dependency (needs the client)

A real **Aescape photo** for `public/images/`. Until provided, implementation
will use a clearly-marked placeholder (an existing interior image or a neutral
placeholder) so layout is verifiable; the live image is swapped in later with no
code change beyond the `imageSrc` path.
