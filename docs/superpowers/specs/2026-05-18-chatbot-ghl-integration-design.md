# Chatbot → GoHighLevel integration

Wire the existing decision-tree chatbot in `public/chatbot/` to the GoHighLevel
workflow we set up for the gift-card popup, so chat visitors become a second
stream of leads in GHL Contacts.

## Goals

- Chat visitors who complete the Name + Phone gate land as GHL contacts.
- Chat-originated leads are distinguishable from popup leads in GHL.
- Mid-conversation note submissions update the same contact and surface the
  note to the team.
- Zero changes to the chatbot's UX or look. No design impact.
- Reuse the GHL infrastructure that already works for the popup — one
  webhook, one workflow.

## Non-goals (v1)

- No email field on the chat lead gate.
- No reCAPTCHA on the chat lead gate.
- No batching of notes (each note submit fires its own GHL trigger).
- No two-way live chat (visitor cannot receive replies from team in the
  chat panel; that is a GHL Webchat Widget feature and is out of scope —
  the curated FAQ tree is the product).
- No reorganization of the chatbot config or node tree.

## Architecture

```
chat-widget.js  ──POST /api/lead──▶  Next.js route  ──POST──▶  GHL Inbound Webhook
   (vanilla JS)    (channel:"chat")     (extended)              (existing)
                                                                    │
                                                                    ▼
                                                          GHL "Website Lead Magnet"
                                                                Workflow
```

One endpoint. One webhook. One workflow. The route discriminates on a
`channel` field in the request body so popup and chat requests can carry
different shapes without forking the GHL hand-off.

## Request shapes

`POST /api/lead`

**Popup (existing, unchanged on the wire)**

```json
{
  "channel": "popup",
  "firstName": "Ada",
  "lastName": "Lovelace",
  "phone": "+14693970434",
  "email": "ada@example.com",
  "consentTransactional": true,
  "consentMarketing": false,
  "captchaToken": "…",
  "captchaBlocked": false
}
```

`channel` is the only new field. If omitted, the route assumes `"popup"` for
back-compat with already-deployed clients.

**Chat (new)**

```json
{
  "channel": "chat",
  "firstName": "Ada",
  "phone": "+14693970434",
  "interest": "Botox",
  "note": "Curious about pricing for forehead lines",
  "tags": ["website-chat", "interest-botox"]
}
```

`firstName` is the chatbot's single `name` field, sent verbatim. `interest`,
`note`, and additional `tags` entries are optional.

## Server-side validation

The route splits on `channel`:

- **`channel === "popup"`** — existing validation: firstName, lastName, phone,
  email format, consentTransactional, plus captcha (token or blocked claim).
  No change.
- **`channel === "chat"`** — validate `firstName` and `phone` only. No
  captcha. No email. No consent flags. Reject with 400 + `fields: […]` if
  either is missing or empty.

`tags` defaults to `["website-chat"]` on the chat branch if the client did
not send one. The server merges client-sent tags with defaults so the GHL
workflow always sees at least `"website-chat"`.

## GHL payload mapping

Both channels feed the same `submitToGhl()` helper that POSTs JSON to
`GHL_WEBHOOK_URL`. The helper is extended to take a discriminated input
type. The payload becomes:

```json
{
  "firstName": "…",
  "lastName": "",             // empty string for chat (GHL accepts blank)
  "email": "",                // empty string for chat
  "phone": "…",
  "consentTransactional": true|false,
  "consentMarketing": false,
  "source": "Website Lead Magnet Popup" | "Website Chatbot",
  "submittedAt": "ISO-8601",
  "captchaVerified": true|false,
  "captchaHostname": "…",
  "tags": ["lead-magnet-popup"] | ["website-chat", …],
  "interest": "…",            // chat only, omitted otherwise
  "note": "…"                 // chat only, omitted otherwise
}
```

Same field shape as today plus two new optional fields (`interest`, `note`)
that only chat leads populate. The popup payload remains byte-identical to
what GHL already accepts.

## GHL workflow change (manual, one click in the GHL UI)

The current workflow has an "Add Contact Tag" action set to **Standard** mode
with the literal tag `lead-magnet-popup`. Switch it to **Dynamic** mode
bound to `{{inboundWebhookRequest.tags[0]}}` so the tag follows the
server-sent value (`lead-magnet-popup` for popup, `website-chat` for chat).
No other workflow changes for v1.

Optionally, the user can later add an If/Else branch keyed off
`{{inboundWebhookRequest.source}}` to run different actions per channel.
Out of scope for v1.

## Chatbot wiring (`public/chatbot/chat-widget.js`)

Replace the `console.log` body of `submitLead()` with a real `fetch` to
`/api/lead`. Key behaviours:

- **Fire-and-forget on the client.** The chat UX never blocks on the
  network. The user keeps interacting with the tree while the lead is in
  flight.
- **One retry on transport failure.** If the fetch throws (offline, DNS,
  CORS) or returns a 5xx, retry once after 500 ms. After that, log a
  warning to the console and stop. The chat continues. Leads are not
  re-queued across page loads.
- **Always send `channel: "chat"`.**
- **Map the chatbot's `name` field to `firstName`.** The chatbot does not
  split names; the GHL workflow's "First Name" mapping uses whatever we
  send. Sending the whole name as firstName produces the cleanest contact
  record without invasive UX changes.
- **Default tag.** Always include `"website-chat"` in the tags array. The
  existing chatbot config already adds node-specific tags (e.g. from the
  note-capture nodes) — those flow through unchanged.

The existing `submitLead()` is called twice in the widget: once on the
gate, once per note submission. Both call sites already pass the right
shape; only the body of `submitLead()` changes.

## Files touched

- `public/chatbot/chat-widget.js` — implement `submitLead()` body.
- `src/app/api/lead/route.ts` — add `channel` discriminator, branch
  validation, extend `submitToGhl()` shape.
- `public/chatbot/README.md` — update the GHL wiring section to point at
  the new path instead of the direct-API placeholder.

No new files. No new env vars. No new dependencies.

## Testing

- **Server unit-style check via curl.** POST `channel: "chat"` with valid
  + invalid bodies; confirm 200/400 responses match the spec.
- **End-to-end via dev server.** Open chatbot, fill gate, submit; verify
  GHL contact lands with tag `website-chat` and source `Website Chatbot`.
  Then submit a note; verify same contact updates and the note flows
  through the workflow.
- **Visual regression of popup.** Submit popup; confirm popup leads still
  tag as `lead-magnet-popup` and the GHL contact is identical to what
  shipped today.
- **Build + typecheck.** `npm run build` and `npx tsc --noEmit` clean.

## Risks

- **GHL dynamic tag binding is a manual step.** If the user does not flip
  the workflow's Add Tag action to Dynamic, every lead (popup and chat
  alike) will keep landing with the same hardcoded `lead-magnet-popup`
  tag. The contact's `Source` field still differentiates them, so this is
  graceful degradation, not data loss. Implementation should include a
  README note flagging the manual step.
- **Chatbot fire-and-forget loses leads on offline failure.** Acceptable
  trade-off for v1 to keep the chat UX snappy. Server-side log of every
  inbound request remains the audit trail of last resort.
- **Premium-trigger cost.** Each `submitLead()` call is one execution.
  Chatty visitors (gate + N notes) cost more than popup leads (1 fire).
  Negligible at current traffic; revisit with batching if it stops being
  negligible.

## Open questions

None at design time. Decisions previously settled with the user:

- Same workflow vs separate → **same**.
- Email on chat gate → **no**.
- Captcha on chat gate → **no**.
- Live two-way chat via GHL Webchat Widget → **no** (keep curated tree).
