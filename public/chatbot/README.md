# Rejuvenate & Refine — FAQ chatbot widget

A pure-frontend, zero-dependency decision-tree chatbot. It captures a lead
(Name + Phone) **before** showing any menu, then walks the visitor through a
button-only FAQ tree built from the real site content.

## Files

| File | What it is |
| --- | --- |
| `chat-widget.js` | The widget engine. Vanilla JS, Shadow DOM, no dependencies. You should rarely need to touch this. |
| `chat-config.json` | All the content — lead form copy, the decision tree, every service node, FAQs, contact info. **Edit this to change what the bot says.** |
| `README.md` | This file. |

## Embedding

The widget is already loaded site-wide on this Next.js site via
`src/app/layout.tsx`:

```tsx
<Script src="/chatbot/chat-widget.js" strategy="afterInteractive" />
```

To embed it on **any other site**, drop one line before `</body>`:

```html
<script src="https://your-domain.com/chatbot/chat-widget.js"></script>
```

The script self-injects a floating bubble (bottom-right), a one-time teaser,
and the chat panel. It loads `chat-config.json` from the same `/chatbot/`
path on first open, so keep the two files together.

## Editing content

Open `chat-config.json`. Everything the bot says lives there.

- **`brand`** — name, avatar image path, footer text.
- **`teaser`** — the little "have a question?" bubble text.
- **`leadForm`** — greeting, field labels, the Interest dropdown options,
  submit button label, disclaimer.
- **`contact`** — address, phone, email, maps URL, hours.
- **`nodes`** — the decision tree. Each node has an `id` (its key) and:
  - `message` — the bot's text. `{name}` is replaced with the visitor's
    name; `{contact.phoneHref}` etc. pull from the `contact` block.
  - `title` / `subtitle` — optional; used by service nodes for a bold
    headline + italic technical name.
  - `facts` — optional list of `{ label, value }` rows (treatment facts).
  - `faqs` — optional list of `{ q, a }`; rendered as tap-to-reveal Q&A.
  - `showContact: true` — renders the full contact block.
  - `noteCapture` — `{ tag, placeholder }`; renders a message box + Send.
  - `options` — the buttons. Each option has a `label` plus exactly one of:
    - `goto: "node-id"` — navigate to another node
    - `back: true` — go back one step
    - `href: "..."` — open a link (supports `{contact.mapsUrl}` tokens)

To add a service, add a `svc-…` node and a matching `faq-…` node, then add a
`goto` button to the relevant `cat-…` node. To change a description or FAQ,
edit it in place — no code changes needed.

## GoHighLevel integration

`submitLead()` in `chat-widget.js` POSTs to `/api/lead` with
`channel: "chat"`. The Next.js route handler validates the payload
(firstName + phone required; no email, no captcha for chat) and forwards
the lead to the same GHL Inbound Webhook the gift-card popup uses
(`GHL_WEBHOOK_URL` in `.env.local`). One workflow handles both channels.

The function is called twice during a chat:

1. When the visitor submits the lead form (Name + Phone + Interest) — the
   contact is created in GHL.
2. Whenever the visitor sends a note via "Talk to someone" or
   "Book a consultation" — the same contact is updated and the note is
   forwarded with the conversation-specific tag (`website-chat` or
   `wants-to-book`).

The submission is **fire-and-forget** on the chat UX. If the server is
unreachable or returns a 5xx, the widget retries once after 500 ms; on a
client error (4xx) it does not retry. Either way the chat continues — the
visitor never sees a network error.

The `lead` object passed to `submitLead()` looks like:

```js
{ name, phone, interest, note?, tags: [...] }
```

`name` becomes `firstName` in the GHL contact. GHL contacts are deduped by
phone, so the second submission (the note) updates the same record rather
than creating a duplicate.

> The webhook URL lives server-side in `.env.local` and is never exposed to
> the browser. Switching the chat to a different GHL location is just a
> matter of updating that one env var; nothing in this widget changes.

## Behavior notes

- The widget renders inside a **Shadow DOM**, so its styles never collide
  with the site (and the site's CSS never leaks into it).
- Lead capture is mandatory — there is no way into the tree without
  submitting Name + Phone.
- If `chat-config.json` fails to load, the panel shows a fallback with the
  phone number rather than breaking.
- State is in-memory only. Closing and reopening the bubble in the same
  session resumes where the visitor left off; a page reload starts fresh.
