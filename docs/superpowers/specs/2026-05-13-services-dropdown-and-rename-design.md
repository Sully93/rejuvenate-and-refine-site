# Services dropdown rebuild + category rename — design

Status: approved (2026-05-13)
Branch: `andreea/photos-copy`

## Goal

Reframe the three service categories around pain-point / outcome language and
restructure the nav Services dropdown so high-intent concerns (hair loss,
weight loss, hormones) are reachable in one click. The dropdown is the only
nav item with a sub-menu; everything else stays a flat link.

## Final names

| Old label | New label |
| --- | --- |
| Laser & Skin | **Smooth & Renew** |
| Injectables / Injectables & Fillers | **Soften & Lift** |
| Wellness & Optimization | **Strengthen & Rebalance** |

The categorization (which services live in each bucket) does not change. The
service detail pages, slugs, and section anchor IDs do not change.

## Dropdown structure

```
SERVICES ▾
─────────────────────────
Smooth & Renew          → /services#laser
Soften & Lift           → /services#injectables
Strengthen & Rebalance  → /services#wellness
   ─── (visual divider) ───
Hair Loss               → /services/prp-prf-therapy
Weight Loss             → /services/medical-weight-loss
Hormones & Menopause    → /services/hormone-optimization
─────────────────────────
→ View all services     → /services
```

The top three are the renamed broad categories. The middle three are direct
links to the single existing service page that owns that concern. The footer
links to the full services hub.

Visual treatment: a horizontal `border-linen` divider between the verb-pair
trio and the concern trio, and another above "View all services". Same brand
palette as the rest of the dropdown (cream surface, warm-dark text, brass
hover).

### Trigger behavior (unchanged from current state)

- Desktop (lg+): hover or keyboard focus opens the dropdown. Clicking
  "Services" itself navigates to `/services`. `Escape` closes the panel.
- Mobile (< lg): the mobile menu shows the same items indented under
  "Services". Tapping "Services" navigates to `/services`.

## Files that change

### 1. Dropdown definition

- `src/components/layout/Header.tsx` — update `navItems[Services].dropdown` to
  the six items above (three verb-pair entries plus three concern entries),
  with a separator between the two groups. Two cleanest implementations:
  (a) extend the `NavSubItem` type with an optional `groupEnd?: boolean` so
  the renderer adds a `border-t border-linen mt-1 pt-1` to the next item, or
  (b) restructure `dropdown` as a list of groups (`{ items: NavSubItem[] }[]`)
  and render a `<div role="separator">` between groups. Plan must pick one.
  The "View all services" footer stays separate from the group structure
  (already rendered below the `.map` in the current code).

### 2. Renamed category labels (display strings only)

- `src/app/page.tsx:122,128,134` — `tag` strings on the "What we offer" cards.
- `src/app/services/page.tsx:135,141,147` — `sections[].title` for the three
  service-page sections.
- `src/lib/services/laser-skin.tsx` — `breadcrumb` field on all 9 services
  (currently `"Services > Laser & Skin"` → `"Services > Smooth & Renew"`).
- `src/lib/services/injectables.tsx` — `breadcrumb` on 3 services
  (`"Services > Injectables"` → `"Services > Soften & Lift"`).
- `src/lib/services/wellness.tsx` — `breadcrumb` on 5 services
  (`"Services > Wellness"` → `"Services > Strengthen & Rebalance"`).

## Out of scope

- New concern-bundle landing pages (Hair Loss / Weight Loss / Hormones each
  link to the existing single service page).
- Section anchor IDs (`#laser`, `#injectables`, `#wellness`) stay as-is —
  they're stable technical IDs and changing them would break inbound links.
- URL slugs for service detail pages stay as-is for the same reason.
- The Lenis hash-scroll behavior on cross-page navigation is a separate fix;
  not blocking this work.
- Any mega-menu / two-column layout.

## Risks / things to watch

- **Breadcrumb readability.** "Services > Strengthen & Rebalance >
  Hormone Optimization" is more lyrical than the current "Services > Wellness
  > Hormone Optimization". Acceptable: matches the rest of the brand voice
  and the navigation. Flagged here in case it reads awkwardly on the live
  site; can be revised post-launch without re-touching the rest.
- **The home page "What we offer" cards** carry short descriptions tuned to
  the old labels (e.g. "Multiple technologies, one physician. Every laser and
  skin treatment…"). Card descriptions are not part of this scope but may
  want a copy pass in a follow-up.

## Testing checklist (manual)

After implementation:

- Hover Services on desktop → dropdown shows 7 items with the divider between
  outcome trio and concern trio.
- Click each item → correct destination URL.
- Open mobile menu → indented sub-list under Services matches dropdown order.
- Visit `/` → "What we offer" cards show new tag labels.
- Visit `/services` → three section titles read the new names.
- Visit any service detail page → breadcrumb reflects the new category name.
- `npm run typecheck` clean.
