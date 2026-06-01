# SEO Implementation Plan

**Source:** *Tactical SEO Fix Playbook* by Dr. George Birnbach & David Goldman (MedSpa Performance Academy)
**Target:** Rejuvenate & Refine — rank into the Prosper, TX "med spa" 3-pack within 30–60 days
**This document:** translates the playbook into concrete, codebase-grounded engineering work for *this* Next.js repo, separates code work from operations work, and sequences it.

---

## How this repo differs from the playbook's assumptions

The playbook author audited the **live site**, not the source. Three architectural facts change the implementation:

| Playbook assumption | Reality in this repo | Consequence |
|---|---|---|
| 17 services = 17 page files; hand-edit each | Services are **data-driven**: `src/lib/services/{injectables,laser-skin,wellness}.tsx` → `ServiceData[]` → one dynamic route `src/app/services/[slug]/page.tsx` | Titles, descriptions, `MedicalProcedure` + `FAQPage` schema all generate **centrally** from existing data. One change covers all 17. `ServiceData` already has `slug`, `h1`, `subtitle`, `faqs`. |
| "Just add a `metadata` export to each `page.tsx`" | 6 pages are `"use client"`: home, `/about`, `/services` (hub), `/blog`, and all 4 blog posts | Client components **cannot** export `metadata`. Each needs a server-wrapper refactor (below). |
| Paste `<script>` tags into `<head>` | App Router; JSON-LD via React, metadata via the Metadata API, scripts via `next/script` | No raw `<head>` editing. Use idiomatic Next 16 APIs. |

Other findings:
- **No `sitemap.ts` / `robots.ts`** exist → create them (playbook says "submit sitemap" but there's nothing to submit yet).
- **Plausible only** confirmed (`src/app/layout.tsx:47`). No GA4/GTM/Meta Pixel.
- **`/services/botox`** is a redirect to `/services/neuromodulators` — not a duplicate-content issue. Leave as-is.
- Deploys via **`@opennextjs/cloudflare`** — metadata/JSON-LD/`next/script` all work normally; just verify GTM loads in the deployed worker.
- Root metadata (`layout.tsx:26`) has the duplicate title/description, no canonical, no OG. Confirmed.

---

## Scope split: code vs. operations

This plan covers the **engineering workstream only** (what ships in this repo). The playbook's other ~70% is operational and owned by the practice team — listed at the end so nothing is dropped, but it is **not** developer work:

- GBP build-out (categories, services, products, Q&A, photos, posts)
- 64 retroactive review responses + the 24-hour response ritual
- Citations (Tier 1–3), chamber memberships, magazine pitches
- Creating tracking **accounts** and supplying IDs (we wire them; they own them)

---

## Inputs needed from the client before certain code can ship

These are hard blockers for specific tasks — collect early:

1. **GTM container ID** (`GTM-XXXXXXX`), **GA4 measurement ID**, **Meta Pixel ID** — for the analytics task.
2. **OG share image(s)** — at least one 1200×630 `og-image.jpg`; ideally per-category. Needed for Open Graph.
3. **Confirmed social URLs** (Facebook / Instagram / TikTok) for `sameAs` in schema.
4. **Dr. Robledo's exact board names** (the playbook flags "American Board of ___" is unnamed) and a portrait image path — for the Physician schema + About page E-E-A-T.
5. **Canonical production domain** — confirm `https://rejuvenateandrefine.com` (no `www`) so canonical/OG/schema URLs are consistent.
6. **Boulevard booking-confirmation signal** — what fires on a completed booking (URL, event, or DOM state) so GTM can track the conversion.

Where an input is missing, the code is built to read from an env var / config constant so it can ship with a placeholder and be flipped on later.

---

## Engineering workstream

Ordered by leverage and dependency. Each task notes the files touched and the approach. **TDD where there's logic** (schema/metadata generators, sitemap) — write a test asserting the generated output first, per repo convention.

### Phase 1 — Metadata foundation (playbook Fix #1, #2)

**1.1 Central SEO config**
Create `src/lib/seo.ts`: site constants (name, domain, NAP, phone, geo, social `sameAs`, default OG image) as the single source of truth. Everything downstream imports from here. This also fixes the **NAP inconsistency** the playbook flags (`Prairie Dr Suite 402` vs `Prairie Drive Ste 402`) by defining one canonical format.

**1.2 Server-wrapper refactor for client pages**
For each `"use client"` page that needs metadata, split it:
- Rename the existing client component file's default export to e.g. `HomePageClient` and move it to `src/app/page.client.tsx` (or `_components/`).
- Make `src/app/page.tsx` a **server** component that `export const metadata` (or `generateMetadata`) and renders `<HomePageClient />`.

Pages to refactor: `/` (home), `/about`, `/services` (hub), `/blog`, and the 4 blog posts.
*(Contact, privacy, terms, and `/services/[slug]` are already server components — add metadata directly.)*

**1.3 Per-page titles + descriptions**
Apply the playbook's exact title/description mapping (playbook pp. "Fix #1/#2"):
- Static pages: literal `metadata` exports.
- `/services/[slug]`: `generateMetadata({ params })` reads the `ServiceData` and produces `"{service} Prosper TX | Rejuvenate & Refine"` + the templated description. One function, all 17.
- Add a `metadataBase` and a `title.template` (`"%s | Rejuvenate & Refine"`) in root layout so titles compose cleanly and OG/canonical URLs resolve absolutely.

**1.4 Canonical tags** — add `alternates.canonical` per page (self-referential), driven by the route. Covered by the same metadata objects.

**Acceptance:** every route returns a unique `<title>`, unique `<meta description>` < 155 chars, and a self-referential canonical. Verify with a crawl script over the built site.

### Phase 2 — Structured data / JSON-LD (playbook Schema #1–#6) — *highest leverage*

Build a typed JSON-LD helper and a `<JsonLd>` component (renders `<script type="application/ld+json">` from an object). All schema generated from `src/lib/seo.ts` + `ServiceData`, so it stays truthful and auto-updates.

- **2.1 LocalBusiness + MedicalBusiness** — site-wide, in root `layout.tsx`, with `@id`, NAP, geo, hours, `sameAs`, `founder`, `aggregateRating`. ⚠️ `aggregateRating` (`reviewCount`/`ratingValue`) lives in `seo.ts` as a constant the team updates monthly — add a code comment + a line in the ops checklist.
- **2.2 Physician** — `/about`, from a `doctor` config object (needs board names from client).
- **2.3 MedicalProcedure** — generated per service in `/services/[slug]` from `ServiceData`. One generator, 17 outputs.
- **2.4 FAQPage** — generated from `data.faqs` (already rendered on-page by `FaqSection`, `ServiceDetailPage.tsx:154`, so schema matches visible content — Google-compliant). Also add to the homepage `FAQAccordion`.
- **2.5 MedicalScholarlyArticle** — per blog post. Add `author`/`datePublished`/`dateModified`/`wordCount`/`about` to each post (store as frontmatter-style constants in the post files).
- **2.6 BreadcrumbList** — generated for all inner pages from the route. `ServiceData.breadcrumb` already exists to seed labels.

**Acceptance:** every page type validated against Google Rich Results Test, **zero errors/zero warnings** (playbook's non-negotiable). Add a unit test per generator asserting required fields + `@id` linkage.

### Phase 3 — Open Graph + Twitter cards (playbook "Open Graph" section)

- Add `openGraph` + `twitter` blocks to each page's metadata (composes with Phase 1).
- Consider Next's file-based `opengraph-image` for auto-generated cards if dedicated images aren't supplied per page; fall back to the default `og-image.jpg` from `seo.ts`.
- **Blocker:** needs the OG image asset(s) (input #2).

**Acceptance:** Facebook Sharing Debugger + Twitter Card Validator show correct previews for home, a service, and a blog post.

### Phase 4 — Analytics / tracking (playbook "Tracking Pixels")

- Add GTM via `next/script` in `layout.tsx` (head loader + `<noscript>` body iframe), reading the container ID from `NEXT_PUBLIC_GTM_ID`. Keep Plausible (privacy-first) running alongside.
- GA4 + Meta Pixel are configured **inside GTM**, not in code (per playbook) — so code work is just the container.
- Wire the Boulevard booking-confirmation conversion event once the team confirms the signal (input #6).
- **Blocker:** needs IDs (input #1).

**Acceptance:** GTM Preview shows the container firing in the deployed Cloudflare worker; GA4 realtime registers a pageview.

### Phase 5 — Crawl infrastructure

- **5.1** `src/app/sitemap.ts` — generate from static routes + `allServiceSlugs` + blog slugs (+ future neighborhood pages). Auto-stays-current.
- **5.2** `src/app/robots.ts` — allow all, point to sitemap, (optionally allow `GPTBot`/`ClaudeBot`/`PerplexityBot` per the GEO angle).
- Submit to Google Search Console + Bing Webmaster Tools (ops, but unblocked by 5.1/5.2).

### Phase 6 — On-page content fixes (playbook "Page Content Fixes")

Copy/structure changes; lower technical risk, real ranking value:
- **Homepage:** add surrounding-city mentions (Celina, Frisco, McKinney, Aubrey, Windsong Ranch, Light Farms) in the "Find us in Prosper" section + hero subhead + footer; add click-to-call phone in header + footer NAP; apply canonical NAP format (fixes `page.tsx:253` "Prairie Dr Suite 402").
- **Services hub** (`/services`): expand from ~317 → 800+ words (category intros, "Not sure where to start?" CTA, surrounding cities). *Needs copy — flag to client or draft for approval.*
- **About:** add "Prosper, TX" to subtitle, named boards + residency/fellowship, portrait, "Why Prosper?" block, embed GBP map.
- **Blog posts:** author byline, visible publish/updated dates, 2–4 internal links to service pages, bottom CTA card.
- **Contact:** expand ~96 → 350–500 words (what-to-expect, driving directions from Frisco/McKinney/Celina, structured hours, embed Boulevard widget inline).

### Phase 7 — Local landing pages (playbook Weeks 3–4)

New routes for surrounding cities, reusing the service-hub layout with geo-targeted copy:
- `/med-spa-celina-tx`, `/med-spa-frisco-tx`, `/med-spa-mckinney-tx`
- Add to sitemap automatically (Phase 5 makes this free).
- ⚠️ Avoid thin/duplicate content — each needs genuinely localized copy, not a find-replace of the city name (Google penalizes doorway pages). *Needs real copy.*

---

## Suggested sequencing (maps to the playbook's 30-day sprint)

| Sprint slot | Engineering tasks |
|---|---|
| **Days 1–2 (Dev Sprint)** | Phase 1 (metadata foundation + refactor), Phase 2 (all schema), Phase 3 (OG — if assets ready), Phase 5 (sitemap/robots). Phase 4 (GTM) if IDs ready. |
| **Week 2** | Verify schema in Rich Results Test (all page types); finish Phase 3/4 once assets/IDs land; Phase 6 homepage + services-hub copy. |
| **Week 3** | Phase 6 about/contact/blog; begin Phase 7 (`/med-spa-celina-tx`). |
| **Week 4** | Phase 7 Frisco + McKinney pages; confirm sitemap covers them; update `aggregateRating` constant. |

Phases 1, 2, and 5 are independent and can land in the first PR. Phase 3/4 are gated on client inputs. Phase 6/7 are gated on copy.

---

## Verification checklist (before declaring any phase done)

- [ ] `npm run build` succeeds (Turbopack + OpenNext).
- [ ] Crawl built output: every route has unique title (<60), description (<155), self-canonical.
- [ ] Each schema type passes Google Rich Results Test with 0 errors / 0 warnings.
- [ ] OG previews render in FB/Twitter validators.
- [ ] GTM fires in the deployed worker (not just locally).
- [ ] Unit tests pass for schema + metadata generators.
- [ ] Lighthouse SEO score = 100 on home, a service, a blog post.

---

## Operations workstream (NOT developer work — practice team owns)

Tracked here so it isn't lost, but assigned to the team (playbook assigns most to Grace Moreno, Practice Manager):

1. **GBP build-out** — 7 secondary categories; 748-char "From the Business" description; all 19 service entries; 10 products; seed 20 Q&A; weekly post cadence.
2. **Photos** — 15 → 75+ over 30 days, EXIF geo-tagged, descriptive filenames.
3. **Review responses** — 64 retroactive (48h sprint) + 24-hour rule going forward; daily 8 AM check.
4. **Citations** — Tier 1 (10 free), Tier 2 (med/aesthetic directories), Tier 3 (local/chambers). One exact NAP format everywhere.
5. **Provider directories** — RealSelf, HealthGrades, Letybo/Dysport/Sciton/Silfirm find-a-provider.
6. **Monthly schema update** — give the team the one-line `aggregateRating` constant in `src/lib/seo.ts` to update as reviews grow (65 → 73 → 80 → 95+).
7. **Tracking accounts** — create GA4 property, GTM container, Meta Pixel; hand IDs to dev (input #1).
8. **Measurement** — pull GBP Insights + Search Console baselines now; 30/60/90-day reports.

---

## Open decisions for the client

- Who writes the new copy (services hub, about blocks, contact, 3 neighborhood pages) — client, or do we draft for their approval?
- Confirm canonical domain + that `aggregateRating` in schema is acceptable to keep manually synced (vs. a future GBP API integration).
- Priority order if not everything ships at once: recommended = **Schema → Metadata → Sitemap/robots → OG → GTM → content → neighborhood pages**.
