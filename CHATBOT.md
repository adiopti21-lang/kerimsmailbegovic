# "Pitajte Kerima" — citizen message relay

## What is built now (Phase 1)

A citizen opens the popout, types a question, leaves a name and a contact,
and sends. The message goes to `POST /api/chat`, which forwards it to
whichever channel is configured and returns success only if delivery
actually succeeded.

```
Citizen -> chat widget -> /api/chat -> Slack  OR  Telegram -> Kerim's phone
                              |
                              +-- dev only: .messages/inbox.jsonl
```

The contact form in the Kontakt section posts to the same endpoint with
`origin: "contact-form"`, so both entry points land in one place.

### Delivery channels, in priority order

1. `SLACK_WEBHOOK_URL`
2. `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`
3. Local JSONL file — **development only**

If nothing is configured in production the endpoint returns **503** and the
citizen is told the message did not go through. It never shows a success
screen for a message nobody received.

---

## Setting up Telegram (recommended — 3 minutes, goes straight to his phone)

1. On Kerim's phone, open Telegram and message **@BotFather**
2. Send `/newbot`, pick a name, copy the token it gives back
3. Send any message to the new bot (this creates the chat)
4. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy
   `result[0].message.chat.id`
5. Put both into `.env.local`:

```
TELEGRAM_BOT_TOKEN=8123456789:AAF...
TELEGRAM_CHAT_ID=123456789
```

6. Restart `npm run dev`

## Setting up Slack instead

1. Create an app at <https://api.slack.com/apps> → *From scratch*
2. Enable **Incoming Webhooks**, click *Add New Webhook to Workspace*
3. Pick the channel, copy the URL into `.env.local`:

```
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/T000/B000/xxxx
```

WhatsApp is possible but needs a Meta Business account and a paid provider
(Twilio, 360dialog). Telegram gets the same result today for nothing.

---

## Phase 2 — AI-drafted answers with approve / edit / send

**Not built yet.** This is the design so Phase 1 does not have to be rewritten.

Intended flow:

```
Citizen question
   -> /api/chat stores it, assigns messageId
   -> Claude drafts a suggested reply from a knowledge base of
      Kerim's positions + past answers
   -> Kerim gets ONE message with the question, the draft, and 3 buttons:

        [ Pošalji ]   [ Uredi ]   [ Napisat ću sam ]

   -> "Pošalji"      : reply goes to the citizen as-is
      "Uredi"        : opens the draft in an editable field, then sends
      "Napisat ću sam": blank field, he writes it himself
   -> reply delivered to the citizen by email or SMS
```

### What Phase 1 already provides

- Every message gets a stable `messageId` — the key an approval flow needs
- Slack messages are sent as **Block Kit**, so action buttons can be appended
  to the existing block array without changing the message shape
- Both entry points converge on one endpoint, so there is one place to hook in

### What Phase 2 needs adding

| Piece | Why |
|---|---|
| A datastore (Postgres / Upstash / SQLite) | Messages must survive a redeploy to be replied to later. The in-memory rate limiter goes here too. |
| Slack **interactivity** endpoint (`/api/slack/actions`) | Buttons need a public URL to POST to. A webhook alone cannot receive clicks — this requires a full Slack app with a signing secret, and signature verification on every request. |
| Telegram `callback_query` handler | The equivalent if Telegram is the channel — inline keyboard instead of Block Kit. |
| Claude API call to draft the reply | Model: `claude-sonnet-5`. Prompt it with his verified positions from `content/site.ts` plus a growing file of approved past answers. |
| Outbound reply channel | Email (Resend / SendGrid) or SMS. The citizen leaves one contact; the reply has to go back on it. |

### Two things to decide before building it

1. **Never auto-send.** The draft is a suggestion to Kerim, never a reply to a
   citizen. A wrong answer sent in a politician's name is not recoverable.
   Approval must be an explicit human action every time.
2. **Say so on the page.** If AI drafts the answers, the citizen should be told
   a person reviews every reply before it is sent. That belongs in
   `chatbot.consentNote` in `content/site.ts`.

---

## Two routes: chat is quick, the form is formal

| Route | Where | Goes to |
|---|---|---|
| **Chat** ("Pitajte Kerima") | floating launcher | `/api/chat` → Slack / Telegram |
| **Formular** (vijećnička inicijativa) | Kontakt section CTA (the only button), "Otvorite formular" link in the chat | Web3Forms → Kerim's e-mail |

The chat has ONE mode now (`origin: chat-widget`, location optional). The old
`initiative` mode, its 40-character minimum, required location and monthly cap
were removed when the form took over the formal route. The form is
`components/InicijativaForm.tsx`; its setup (Web3Forms key, attachments) is in
that file's header comment.

## Rate limiting (chat)

A burst limit alone bounds nothing: 5/minute still permits 7200 messages a
day. Since a human reads every one, the **daily** cap is the real limit.

| Tier | Limit | Purpose |
|---|---|---|
| burst | 5 / minute | stops a fast script |
| daily | 10 / 24h | total messages from one address |

**Validation runs before a slot is spent.** A too-short message returns 400
without consuming one — a typo should not cost someone a daily allowance.

Verify with `node scripts/test-limits.mjs` (4 assertions against the live
endpoint, including that rejects don't burn slots and that limits are
per-address).

### Production caveat

Counters are in-memory, so they reset on redeploy, and on a serverless host
each instance keeps its own — which weakens the bound without removing it.
Move `BUCKETS` to Redis/Upstash keyed identically before launch.

## Other anti-spam in place

- Honeypot field — visually hidden, not `display:none`, so bots fill it
- Length caps on every field
- Minimum message length of 5 characters
