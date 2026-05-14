# Decision-tree FAQ chatbot widget — design

Status: approved (2026-05-14)
Branch: `andreea/photos-copy`

## Goal

A pure-frontend, no-backend FAQ chatbot for the Rejuvenate & Refine site.
Captures Name + Phone as a lead **before** showing any menu, then walks the
visitor through a button-only decision tree built entirely from the real
content already on the site. Styled to match the GoHighLevel / LeadAR
reference (white panel, blue submit, floating bubble, teaser).

No free-text chat except the explicit "Talk to someone" / "Book a
consultation" note fields. No API calls — `submitLead()` is a console.log
placeholder with a commented GHL `fetch` ready to uncomment.

## Files

```
public/chatbot/
  chat-widget.js     vanilla JS, zero deps, Shadow DOM; injects bubble + panel
  chat-config.json   all content: lead form, tree, 17 service nodes, contact
  README.md          embed snippet + how to connect GoHighLevel later
```

Served at `/chatbot/*`. Loaded site-wide via
`<Script src="/chatbot/chat-widget.js" strategy="afterInteractive" />` in
`src/app/layout.tsx`. README documents the portable `<script>` embed for use
on any site.

## Architecture

`chat-widget.js` is the rendering engine; `chat-config.json` is the content.
The script:

1. On load, injects a host element with an attached **Shadow DOM** so the
   widget's CSS is isolated from the site's Tailwind/Lenis and vice versa.
2. Renders the floating bubble (bottom-right, pulse animation on first load)
   plus a teaser bubble ("Hi there, have a question? Text us here").
3. `fetch('/chatbot/chat-config.json')` once on first open; caches the result.
4. Runs a small state machine. No framework.

### State machine

```
closed ──click bubble──▶ leadForm ──submit──▶ chat(nodeId)
  ▲                          │                   │
  └──────────click X─────────┴───────────────────┘

chat: a nodeStack array drives "← Back". Current node = top of stack.
```

States: `closed`, `leadForm`, `chat`. Within `chat`, the active tree node id
is the top of `nodeStack`; Back pops it.

### Data flow

- Lead form submit → builds a `lead` object `{ name, phone, interest }` →
  calls `submitLead(lead)` → transitions to `chat`, renders the `main` node,
  greets by name.
- Note nodes ("Talk to someone", "Book a consultation") → append `note` and
  `tags` to the stored lead → call `submitLead()` again → confirmation node.
- `submitLead` (exact placeholder from the brief):

  ```js
  async function submitLead(lead) {
    console.log('[LEAD]', lead);
    // TODO: uncomment when GHL account is ready:
    // await fetch('https://services.leadconnectorhq.com/contacts/', {
    //   method: 'POST',
    //   headers: { Authorization: 'Bearer ' + GHL_API_KEY,
    //              'Content-Type': 'application/json' },
    //   body: JSON.stringify({ firstName: lead.name, phone: lead.phone,
    //                          tags: lead.tags || ['website-chat'] })
    // });
  }
  ```

## chat-config.json shape

```jsonc
{
  "brand": {
    "name": "Rejuvenate & Refine",
    "avatar": "/images/DrRobledo.webp",
    "footerText": "Rejuvenate & Refine"
  },
  "teaser": { "text": "Hi there, have a question? Text us here" },
  "leadForm": {
    "greeting": "Have a question? Dr. Robledo's team will get right back to you.",
    "nameLabel": "Name *",
    "phoneLabel": "Phone *",
    "interestLabel": "I'm interested in",
    "interests": [
      "Smooth & Renew", "Soften & Lift", "Strengthen & Rebalance",
      "Hair Loss", "Weight Loss", "Hormones & Menopause", "Not sure yet"
    ],
    "submitLabel": "Start Chatting",
    "disclaimer": "By submitting you agree to receive SMS or emails. Rates may apply."
  },
  "contact": {
    "address": "2120 Prairie Drive Ste 402, Prosper, TX 75078",
    "phone": "(469) 397-0434",
    "phoneHref": "tel:+14693970434",
    "email": "info@rejuvenateandrefine.com",
    "mapsUrl": "https://maps.google.com/?q=2120+Prairie+Dr+Suite+402+Prosper+TX+75078",
    "hours": [
      { "day": "Mon, Tue", "time": "By Appointment" },
      { "day": "Wed to Fri", "time": "9:00 AM to 5:00 PM" },
      { "day": "Saturday", "time": "9:00 AM to 3:00 PM" },
      { "day": "Sunday", "time": "Closed" }
    ]
  },
  "nodes": {
    "main": {
      "message": "Thanks {name}! How can I help you today?",
      "options": [
        { "label": "Smooth & Renew", "goto": "cat-smooth" },
        { "label": "Soften & Lift", "goto": "cat-soften" },
        { "label": "Strengthen & Rebalance", "goto": "cat-strengthen" },
        { "label": "Hair Loss", "goto": "svc-prp-prf-therapy" },
        { "label": "Weight Loss", "goto": "svc-medical-weight-loss" },
        { "label": "Hormones & Menopause", "goto": "svc-hormone-optimization" },
        { "label": "Hours & Location", "goto": "contact" },
        { "label": "Talk to someone", "goto": "note-talk" }
      ]
    },
    "cat-smooth": { "message": "...", "options": [ /* 9 svc-* + Back */ ] },
    "cat-soften": { "message": "...", "options": [ /* 3 svc-* + Back */ ] },
    "cat-strengthen": { "message": "...", "options": [ /* 5 svc-* + Back */ ] },

    "svc-neuromodulators": {
      "title": "Expression Line Treatment",
      "subtitle": "Botox, Letybo, Dysport",
      "message": "<one-paragraph description from ServiceData.subtitle / whatParagraphs[0]>",
      "facts": [
        { "label": "Treatment Time", "value": "15 to 20 min" },
        { "label": "Downtime", "value": "None" },
        { "label": "Results In", "value": "3 to 7 days" },
        { "label": "Lasts", "value": "3 to 4 months" }
      ],
      "options": [
        { "label": "Common questions", "goto": "faq-neuromodulators" },
        { "label": "Book a consultation", "goto": "note-book" },
        { "label": "Talk to someone", "goto": "note-talk" },
        { "label": "← Back", "back": true }
      ]
    },
    /* ...16 more svc-* nodes... */

    "faq-neuromodulators": {
      "message": "Common questions about Expression Line Treatment:",
      "faqs": [
        { "q": "...", "a": "..." }
      ],
      "options": [ { "label": "← Back", "back": true } ]
    },
    /* ...16 more faq-* nodes... */

    "contact": {
      "message": "Here's where to find us:",
      "showContact": true,
      "options": [
        { "label": "Get directions", "href": "{contact.mapsUrl}" },
        { "label": "Call us", "href": "{contact.phoneHref}" },
        { "label": "← Back", "back": true }
      ]
    },

    "note-talk": {
      "message": "Leave a short note and we'll reach out.",
      "noteCapture": { "tag": "website-chat", "placeholder": "I want to know more..." }
    },
    "note-book": {
      "message": "Tell us what you'd like to book and we'll confirm a time.",
      "noteCapture": { "tag": "wants-to-book", "placeholder": "I'd like to book..." }
    },
    "note-sent": {
      "message": "Thanks {name} — we've got your details and will reach out shortly.",
      "options": [ { "label": "Back to menu", "goto": "main" } ]
    }
  }
}
```

Node option grammar: an option has a `label` plus exactly one action —
`goto` (push a node), `back: true` (pop the stack), or `href` (open a link).
`{name}` in any message is interpolated from the captured lead.

### Tree summary

- **main** — 8 buttons (above).
- **cat-smooth / cat-soften / cat-strengthen** — list that category's
  services as `goto` buttons, plus `← Back`. Smooth = 9, Soften = 3,
  Strengthen = 5.
- **svc-{slug}** ×17 — title, technical subtitle, one-paragraph description,
  treatment facts, then `Common questions` / `Book a consultation` /
  `Talk to someone` / `← Back`.
- **faq-{slug}** ×17 — the real `faqs` array for that service, rendered as
  tap-to-reveal Q&A, plus `← Back`.
- **contact** — address, phone, email, hours block + `Get directions` /
  `Call us` / `← Back`.
- **note-talk / note-book** — textarea + Send; `submitLead()` with the tag;
  routes to **note-sent**.
- **note-sent** — confirmation message + a single "Back to menu" button.

The 3 concern buttons on `main` (Hair Loss, Weight Loss, Hormones) `goto`
the service nodes `svc-prp-prf-therapy`, `svc-medical-weight-loss`,
`svc-hormone-optimization` directly.

## Content source mapping

Every service node is populated from `src/lib/services/{injectables,
laser-skin,wellness}.tsx` — `ServiceData`:

| config field | ServiceData source |
| --- | --- |
| `title` | the reframed card title (from `src/app/services/page.tsx`) |
| `subtitle` | the technical subtitle (same) |
| `message` | `subtitle` field, or `whatParagraphs[0]` trimmed to ~1 sentence |
| `facts` | `treatmentDetails` (first 4–5 entries) |
| `faqs` | `faqs` array verbatim |

Contact block from `src/components/layout/Footer.tsx` +
`src/app/contact/page.tsx`. No pricing exists on the site, so no node states
a price; if asked, the FAQ/copy reflects "transparent pricing set at
consultation."

## Styling

Match the reference images:

- **Floating bubble** — bottom-right, ~60px, brand blue, chat icon, pulse
  ring animation on first load only.
- **Teaser** — small white rounded card above the bubble with avatar +
  "Hi there, have a question? Text us here" and an X; shows once on first
  load, dismissible.
- **Panel** — ~360px wide, white, `border-radius: 16px`, drop shadow; blue
  gradient header with avatar + "Have a question?" + collapse chevron.
- **Lead form** — avatar top-left, greeting bubble, Name / Phone / Interest
  fields, disclaimer in a grey box, blue **Start Chatting** button.
- **Chat** — bot bubbles left (with small avatar), user choices right (blue),
  full-width stacked option buttons under the latest bot message; service
  nodes render the facts as a small label/value list inside the bubble.
- **Transitions** — slide/fade between lead form and chat; new bubbles fade
  in.
- **Footer** — thin "Rejuvenate & Refine" text line at the panel bottom.
- **Mobile** — panel goes near-fullscreen (inset with small margins);
  bubble stays bottom-right.

All styles live inside the Shadow DOM as a single injected `<style>`.

## Watch-outs

- **Bottom-right collision.** The Boulevard booking launcher and the
  gift-card popup also occupy the lower viewport. During implementation,
  load the site and confirm the chatbot bubble doesn't overlap; offset
  vertically (e.g. `bottom: 96px`) or horizontally if it does.
- **Shadow DOM + fonts.** The site's Cormorant/Jost are loaded on
  `document`. Shadow DOM can still use them via `font-family` inheritance
  from the host, but to be safe the widget declares its own system-font
  stack so it renders correctly even when embedded on a site without those
  fonts.
- **Config fetch failure.** If `chat-config.json` fails to load, the widget
  shows a minimal fallback ("Call us at (469) 397-0434") rather than a
  broken panel.
- **`submitLead` is fire-and-forget.** No backend means no delivery
  guarantee yet — the confirmation message is optimistic by design. The
  README must make the GHL wiring step explicit.

## Out of scope

- Real GHL integration (placeholder only, documented in README).
- Free-text conversational AI — this is a fixed decision tree.
- Persistence of chat state across page loads / sessions.
- Analytics events.

## Testing checklist (manual)

- Bubble appears bottom-right with pulse; teaser shows once and dismisses.
- Panel opens to the lead form; Name + Phone required, can't proceed without
  them; Interest dropdown lists the real categories.
- Submit → `[LEAD]` logs in console → smooth transition → bot greets by name.
- Every main-menu button routes correctly; categories list the right
  services; concern buttons jump straight to the right service node.
- Service nodes show real descriptions + treatment facts; FAQ nodes show the
  real Q&A.
- "Talk to someone" / "Book a consultation" capture a note and log a second
  `[LEAD]` with the correct tag; confirmation shows.
- "← Back" works at every depth; "Get directions" / "Call us" open correctly.
- Mobile: panel is usable near-fullscreen.
- No console errors; widget styles don't leak into the site and site styles
  don't leak into the widget.
