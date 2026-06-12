# PicoLO Technology Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Feature the PicoLO picosecond laser (photo + "we use PicoLO" messaging) on the laser tattoo removal and laser skin rejuvenation pages, the services overview page, and SEO descriptions; plus a site-wide em-dash cleanup in customer-facing copy.

**Architecture:** Extend the existing `ServiceData` content model with an optional `technology` block rendered inside the "What It Does" section of the shared `ServiceDetailPage` component. Pages without the block render exactly as today. Content lives in the per-service data files, following the established data-driven pattern.

**Tech Stack:** Next.js 16 (App Router), Tailwind v4 with project design tokens, `next/image`, lucide-react. No test framework exists in this repo; verification is `npm run check` (tsc + eslint) and `npm run build`.

**Spec:** `docs/superpowers/specs/2026-06-12-picolo-technology-section-design.md`

**HARD RULES for all copy in this plan:**
- No em dashes (—) in any customer-facing string. Use a comma, a period, or restructure. (CLAUDE.md rule.)
- All CSS spacing/sizing in `rem`-based Tailwind utilities, never `px`/`em` (exception: letter-spacing tokens). Use token utilities (`text-eyebrow`, `tracking-widest`), never arbitrary tracking values.

---

### Task 1: Optimize and rename the PicoLO photos

**Files:**
- Create: `public/images/picolo.webp` (from `public/images/12348.webp`, angled view)
- Create: `public/images/picolo-front.webp` (from `public/images/12314.webp`, front view)
- Delete: `public/images/12348.webp`, `public/images/12314.webp`

Both source files are 2122×3181 (~1.1–1.2 MB), untracked in git. Target: 1200 px on the long edge, well under 200 KB.

- [ ] **Step 1: Resize and rename**

```bash
cd /Users/andreeaignat/Documents/GitHub/medspa/public/images
sips -Z 1200 12348.webp --out picolo.webp
sips -Z 1200 12314.webp --out picolo-front.webp
```

- [ ] **Step 2: Verify output**

```bash
ls -lh picolo.webp picolo-front.webp
sips -g pixelWidth -g pixelHeight picolo.webp picolo-front.webp
file picolo.webp picolo-front.webp
```

Expected: height 1200, width ~801, each file < 200 KB, format reported as Web/P image. If `sips` fails to write webp on this machine, fall back to `sips -Z 1200 -s format jpeg 12348.webp --out picolo-tmp.jpg && npx --yes sharp-cli -i picolo-tmp.jpg -o picolo.webp` (and same for the front view), then delete the tmp files.

- [ ] **Step 3: Remove originals**

```bash
rm 12348.webp 12314.webp
```

- [ ] **Step 4: Commit**

```bash
cd /Users/andreeaignat/Documents/GitHub/medspa
git add public/images/picolo.webp public/images/picolo-front.webp
git commit -m "chore(images): add optimized PicoLO machine photos"
```

---

### Task 2: Add the `technology` block to the content model and renderer

**Files:**
- Modify: `src/lib/service-types.ts` (interface additions)
- Modify: `src/components/ServiceDetailPage.tsx` (render inside the "What It Does" section, lines 23–35)

- [ ] **Step 1: Check the Next.js 16 image docs (AGENTS.md requirement)**

This repo pins Next 16.2.4 with breaking changes vs. training data. Before writing the component code:

```bash
ls /Users/andreeaignat/Documents/GitHub/medspa/node_modules/next/dist/docs/ | grep -i image
```

Read the matching guide and confirm the `next/image` props used below (`fill`, `sizes`, `className`) are still current. Adjust the Step 3 code if the API differs.

- [ ] **Step 2: Extend `ServiceData`**

In `src/lib/service-types.ts`, add above `export interface ServiceData`:

```ts
export interface TechnologyFact {
  label: string;
  micro: string;
}

export interface TechnologyBlock {
  heading: string;
  paragraphs: string[];
  image: string;
  imageAlt: string;
  /** Which side the photo sits on at desktop widths. Defaults to "left". */
  imagePosition?: "left" | "right";
  facts: TechnologyFact[];
}
```

And inside `ServiceData`, after the `whatParagraphs: string[];` line:

```ts
  /**
   * Optional device spotlight ("Our Technology") rendered at the bottom of
   * the What It Does section. Only pages that define it show it.
   */
  technology?: TechnologyBlock;
```

- [ ] **Step 3: Render the block in `ServiceDetailPage`**

In `src/components/ServiceDetailPage.tsx`:

Add the import at the top (after the existing imports):

```tsx
import Image from "next/image";
```

Then inside section 2 ("What It Does"), insert the block after the closing `</div>` of the paragraphs container (after line 33's `</div>`, still inside the `max-w-[75rem]` wrapper):

```tsx
          {data.technology && (
            <div className="mt-14 grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-10 md:gap-14 items-center">
              <div className={data.technology.imagePosition === "right" ? "md:order-2" : ""}>
                <div className="relative aspect-[2/3] max-w-sm mx-auto md:mx-0 rounded-lg overflow-hidden shadow-lg">
                  <Image
                    src={data.technology.image}
                    alt={data.technology.imageAlt}
                    fill
                    sizes="(min-width: 48rem) 24rem, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div>
                <p className="font-sans text-eyebrow font-medium uppercase tracking-widest text-forest mb-4">
                  Our Technology
                </p>
                <h3 className="font-serif text-2xl md:text-3xl font-normal text-warm-dark mb-5">
                  {data.technology.heading}
                </h3>
                <div className="font-sans text-base text-warm-dark/70 leading-relaxed space-y-4 mb-8">
                  {data.technology.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {data.technology.facts.map((f) => (
                    <div key={f.label} className="bg-cream border border-forest/20 rounded-lg p-5">
                      <h4 className="font-sans text-sm font-medium text-warm-dark mb-1">
                        {f.label}
                      </h4>
                      <p className="font-sans text-xs text-warm-dark/60 leading-relaxed">
                        {f.micro}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
```

Design notes (why this shape): it stays inside the linen section so the page's linen/cream alternation is untouched; fact cards reuse the benefit-card style (`bg-cream border border-forest/20 rounded-lg`); the eyebrow reuses the `text-eyebrow` + `tracking-widest` tokens used elsewhere in this file.

- [ ] **Step 4: Verify types and lint**

```bash
cd /Users/andreeaignat/Documents/GitHub/medspa && npm run check
```

Expected: passes. (No service defines `technology` yet, so all pages still render identically; the conditional renders nothing.)

- [ ] **Step 5: Commit**

```bash
git add src/lib/service-types.ts src/components/ServiceDetailPage.tsx
git commit -m "feat(services): optional Our Technology spotlight on service pages"
```

---

### Task 3: Add PicoLO content to both service pages

**Files:**
- Modify: `src/lib/services/laser-skin.tsx` (two objects: `laserSkinRejuvenation` starts line 81, `laserTattooRemoval` starts line 213)

- [ ] **Step 1: Add the block to `laserTattooRemoval`**

In `src/lib/services/laser-skin.tsx`, inside `laserTattooRemoval`, directly after its `whatParagraphs: [...]` array closes:

```tsx
  technology: {
    heading: "Powered by the PicoLO picosecond laser",
    paragraphs: [
      "We remove tattoos with the PicoLO, a true picosecond laser by Laseroptek. Its pulses last trillionths of a second, fast enough to shatter ink into particles far finer than older nanosecond lasers can. Your body clears those finer particles faster, which means more visible fading from each session.",
      "Shorter pulses also put less heat into the surrounding skin. Sessions are easier to tolerate, and the risk of scarring stays low.",
    ],
    image: "/images/picolo.webp",
    imageAlt: "PicoLO picosecond laser at Rejuvenate & Refine",
    imagePosition: "left",
    facts: [
      { label: "Picosecond pulses", micro: "Finer ink breakdown than nanosecond lasers" },
      { label: "All ink colors", micro: "Multiple wavelengths for black and color ink" },
      { label: "Less heat", micro: "Easier sessions, lower scarring risk" },
    ],
  },
```

- [ ] **Step 2: Add the block to `laserSkinRejuvenation`**

Same file, inside `laserSkinRejuvenation`, directly after its `whatParagraphs: [...]` array closes:

```tsx
  technology: {
    heading: "Gentle pigment correction with the PicoLO",
    paragraphs: [
      "For sun damage and uneven pigment we use the PicoLO picosecond laser, the same device that powers our tattoo removal, set to much gentler parameters. Its ultra-short pulses break up pigment without building heat in the skin the way traditional resurfacing does.",
      "Most patients leave with minimal redness and get right back to their day. When our reviews mention the PICO laser, this is the treatment they are talking about.",
    ],
    image: "/images/picolo-front.webp",
    imageAlt: "PicoLO picosecond laser, front view",
    imagePosition: "right",
    facts: [
      { label: "Pigment & sun damage", micro: "Brown spots and uneven tone" },
      { label: "Minimal redness", micro: "Gentle settings, comfortable sessions" },
      { label: "No downtime", micro: "Back to your day in hours, not weeks" },
    ],
  },
```

- [ ] **Step 3: Verify no em dashes were introduced and types pass**

```bash
grep -n "—" src/lib/services/laser-skin.tsx
npm run check
```

Expected: grep returns nothing; check passes.

- [ ] **Step 4: Visual check**

```bash
npm run dev
```

Open `http://localhost:3000/services/laser-tattoo-removal` and `http://localhost:3000/services/laser-skin-rejuvenation`. Confirm: section appears under the intro text with photo left (tattoo) / right (rejuvenation), three fact cards, correct photos. Check one unaffected page (`/services/laser-hair-removal`) renders unchanged. Check mobile width (~24rem viewport): photo stacks above text, no overflow.

- [ ] **Step 5: Commit**

```bash
git add src/lib/services/laser-skin.tsx
git commit -m "feat(services): PicoLO technology spotlight on tattoo removal + skin rejuvenation"
```

---

### Task 4: Services overview cards

**Files:**
- Modify: `src/app/services/services-content.tsx` (laserSkin array, ~lines 43–70)

- [ ] **Step 1: Update the Tattoo Removal card**

Replace:

```tsx
  {
    title: "Tattoo Removal",
    description: "Wavelength-specific laser technology that removes any ink color.",
    tag: "Laser",
    href: "/services/laser-tattoo-removal",
  },
```

with:

```tsx
  {
    title: "Tattoo Removal",
    description: "PicoLO picosecond laser technology that removes any ink color.",
    tag: "Laser",
    href: "/services/laser-tattoo-removal",
    imageUrl: "/images/picolo.webp",
  },
```

- [ ] **Step 2: Update the Laser Skin Rejuvenation card description**

Replace:

```tsx
    description: "Sun damage, tone, and fine lines corrected with no pain, no downtime protocols.",
```

with:

```tsx
    description: "Sun damage, tone, and fine lines corrected with the PicoLO laser. No pain, no downtime protocols.",
```

- [ ] **Step 3: Verify**

```bash
npm run check
```

Visual check on `http://localhost:3000/services`: the Tattoo Removal card now shows the PicoLO photo; both descriptions mention PicoLO; the laser row layout is not broken.

- [ ] **Step 4: Commit**

```bash
git add src/app/services/services-content.tsx
git commit -m "feat(services): PicoLO photo and mentions on services overview cards"
```

---

### Task 5: SEO descriptions

**Files:**
- Modify: `src/lib/seo.ts` (entries `laser-skin-rejuvenation` ~line 101 and `laser-tattoo-removal` ~line 111)

- [ ] **Step 1: Update both descriptions**

`laser-tattoo-removal`, replace the description with:

```ts
      "Laser tattoo removal in Prosper TX with the PicoLO picosecond laser. Removes ink of all colors. Surgeon-supervised plans. Book at Rejuvenate & Refine.",
```

`laser-skin-rejuvenation`, replace the description with:

```ts
      "Laser skin rejuvenation in Prosper TX. PicoLO picosecond laser clears sun damage and uneven tone with minimal downtime. Book at Rejuvenate & Refine.",
```

- [ ] **Step 2: Verify length ≤ 155 chars and no em dashes**

```bash
node -e "
const a='Laser tattoo removal in Prosper TX with the PicoLO picosecond laser. Removes ink of all colors. Surgeon-supervised plans. Book at Rejuvenate & Refine.';
const b='Laser skin rejuvenation in Prosper TX. PicoLO picosecond laser clears sun damage and uneven tone with minimal downtime. Book at Rejuvenate & Refine.';
console.log(a.length, b.length);"
npm run check
```

Expected: both numbers ≤ 155; check passes.

- [ ] **Step 3: Commit**

```bash
git add src/lib/seo.ts
git commit -m "feat(seo): name the PicoLO in tattoo removal + skin rejuvenation descriptions"
```

---

### Task 6: Site-wide em-dash cleanup in customer-facing copy

**Files:** every file below that contains em dashes in user-visible strings (JSX text, string literals rendered to the page, SEO/JSON-LD strings, llms.txt output). Em dashes in code comments are EXEMPT and stay.

- [ ] **Step 1: Generate the worklist**

```bash
cd /Users/andreeaignat/Documents/GitHub/medspa
grep -rn "—" src --include="*.tsx" --include="*.ts"
```

- [ ] **Step 2: Edit file by file**

Replacement policy, in order of preference per instance:
1. If the em dash joins two independent clauses: split into two sentences with a period.
2. If it sets off an aside or elaboration: use a comma (or a pair of commas).
3. If it introduces a list or restatement: use a colon or restructure.
4. Never substitute a hyphen or double hyphen for an em dash.

Worked examples of the policy:
- `"Real results — no downtime, no pressure."` → `"Real results. No downtime, no pressure."`
- `"Used selectively — never as a default."` → `"Used selectively, never as a default."`

Scope rules:
- **Edit:** visible copy in `src/app/page.tsx`, `src/app/contact/page.tsx`, `src/app/privacy-policy/page.tsx`, `src/app/blog/blog-content.tsx`, `src/app/about/about-content.tsx`, `src/app/services/services-content.tsx`, `src/app/membership/membership-content.tsx`, `src/app/membership/membership-data.ts`, `src/app/llms.txt/route.ts`, `src/lib/seo.ts`, `src/components/GiftCardPopup.tsx`, `src/components/BoulevardWidget.tsx`, `src/components/JsonLd.tsx`, `src/components/layout/Header.tsx`, `src/components/ui/page-hero.tsx`, `src/components/ui/team-member-card.tsx`, `src/components/ui/testimonial-slider.tsx`, and any blog `article.tsx` files that show up in the grep.
- **Skip (comments only or not user-visible):** `src/app/robots.ts`, `src/app/api/lead/route.ts`, `src/components/SmoothScroll.tsx`, `src/lib/brand-colors.ts`, `src/lib/services/google-reviews.ts`, `src/app/button-test/page.tsx` (internal test page), plus any hit that is inside a `//` or `/* */` comment in the files above.
- **Do NOT edit quoted third-party text:** real Google review quotes (e.g. anything rendered from `reviews-snapshot.json` or hard-coded review strings in `src/components/ui/google-reviews.tsx` / `testimonial-slider.tsx`) stay verbatim, even if they contain em dashes. Only fix surrounding R&R-authored copy in those files.

- [ ] **Step 3: Verify**

```bash
grep -rn "—" src --include="*.tsx" --include="*.ts"
```

Expected: remaining hits are ONLY code comments or verbatim third-party review quotes. Re-read each remaining hit and confirm it falls in an exempt category.

```bash
npm run check
```

Expected: passes.

- [ ] **Step 4: Commit**

```bash
git add -A src
git commit -m "style(copy): replace em dashes across customer-facing copy"
```

---

### Task 7: Final verification

- [ ] **Step 1: Full build**

```bash
npm run build
```

Expected: build succeeds, all service pages generate (static params include both edited slugs).

- [ ] **Step 2: Spot-check rendered output**

```bash
npm run dev
```

- `/services/laser-tattoo-removal`: technology section present, photo left, copy has no em dashes.
- `/services/laser-skin-rejuvenation`: technology section present, photo right.
- `/services`: PicoLO photo on the Tattoo Removal card.
- View page source on both service pages: meta description contains "PicoLO".
- One untouched page (`/services/laser-hair-removal`): identical to before.

- [ ] **Step 3: Update plan checkboxes and report**

Mark all completed checkboxes in this plan, then report results (including any deviations) back to the user.

---

## Out of scope

- Homepage, blog content additions, other service pages.
- Editing verbatim Google review text.
- Renaming/optimizing any other site images.
