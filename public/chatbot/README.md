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

## Connecting GoHighLevel (when ready)

Right now `submitLead()` in `chat-widget.js` just logs to the browser
console (`[LEAD] …`). It is called twice:

1. When the visitor submits the lead form (Name + Phone + Interest).
2. Again whenever they send a note via "Talk to someone" or
   "Book a consultation" — with an extra tag (`website-chat` or
   `wants-to-book`) and the `note` text.

To send leads to GoHighLevel, open `chat-widget.js`, find `submitLead`, set
`GHL_API_KEY`, and uncomment the `fetch` block:

```js
async function submitLead(lead) {
  console.log('[LEAD]', lead);
  var GHL_API_KEY = "YOUR_KEY_HERE";
  await fetch("https://services.leadconnectorhq.com/contacts/", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + GHL_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      firstName: lead.name,
      phone: lead.phone,
      tags: lead.tags && lead.tags.length ? lead.tags : ["website-chat"],
    }),
  });
}
```

The `lead` object passed in looks like:

```js
{ name, phone, interest, note?, tags: [...] }
```

> Note: exposing a GHL API key in client-side JS is fine for a simple
> contact-create scope, but for anything sensitive, proxy the request
> through a small serverless endpoint instead.

## Behavior notes

- The widget renders inside a **Shadow DOM**, so its styles never collide
  with the site (and the site's CSS never leaks into it).
- Lead capture is mandatory — there is no way into the tree without
  submitting Name + Phone.
- If `chat-config.json` fails to load, the panel shows a fallback with the
  phone number rather than breaking.
- State is in-memory only. Closing and reopening the bubble in the same
  session resumes where the visitor left off; a page reload starts fresh.
