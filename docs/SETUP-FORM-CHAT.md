# Setup: initiative form and chat delivery

This is the checklist for connecting the site's two ways of reaching Kerim:

- the initiative form (a citizen fills it in; it arrives as an e-mail), and
- the chat widget (a citizen asks a quick question; it arrives in Slack or Telegram).

Nothing here needs code changes. Each service is switched on by environment
variables, and the `.int` tests tell you whether each one works.

Never paste keys, tokens or webhook URLs into chat, tickets or the repository.
They go only into Vercel's environment settings and your local `.env.local` /
`.env.int` (both git-ignored).

## Who gets the form e-mail: the access key decides

The inbox that receives initiatives is decided by the Web3Forms access key, not
by code, and the key is chosen by two environment variables. The rule is the
same on Vercel and on a developer machine; the site never tries to detect where
it runs.

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_WEB3FORMS_KEY` | the default key: Kerim's own mailbox (final setup) |
| `NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE` | when non-empty, the form uses this key instead of the default, and prefixes the e-mail subject with "[TEST]" (temporary setup) |

Neither set: the form shows its "not available" state instead of sending. It
never pretends to deliver. An empty override means the default key is used.

| Phase | Key used | Where set | Who acts |
|---|---|---|---|
| Now (temporary) | `..._KEY_OVERRIDE`, a key created for `adi.opti21@gmail.com`, so every submission lands there marked "[TEST]" | Vercel, Production + Preview, and/or `.env.local` | site owner creates the key and sets the override |
| Final (once the real domain is bought) | `..._KEY`, a key created for Kerim's own mailbox | Vercel (and `.env.local`); delete `..._KEY_OVERRIDE`; redeploy | Kerim creates the key (Web3Forms e-mails the key to that address, so he must do it or forward it); site owner sets the default, deletes the override, redeploys, re-runs I1.09 |

## 1. Web3Forms (initiative form to e-mail)

1. Go to web3forms.com and create an access key. Enter the recipient mailbox
   for the current phase (see the table above). Web3Forms e-mails the key to
   that address.
2. Set the key in Vercel: Project, Settings, Environment Variables, for
   Production AND Preview. For the temporary phase set
   `NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE`; for the final one set
   `NEXT_PUBLIC_WEB3FORMS_KEY` (see the table above). Also put it in `.env.local`
   if you want to try the form locally. The key is public by design (it is in the browser
   bundle); the next two steps are what protect it.
3. In the Web3Forms dashboard, enable hCaptcha for this key.
4. In the dashboard, restrict allowed domains to the production domain and the
   preview domains you use.
5. Find out whether your plan allows server-side submissions. The site posts from
   the browser, so it does not need them, but test I1.02 posts from a server.
   If it fails with "SETUP FINDING", the plan does not allow it. That is not a
   site problem; I1.09 (real browser) is the proof that matters.
6. Redeploy: the key is baked in at build time, so a changed value needs a new build.

## 2. Slack (chat to a channel)

1. Go to api.slack.com/apps and create an app for your workspace.
2. Open Incoming Webhooks, turn it on, then Add New Webhook to Workspace and pick
   the channel.
3. Copy the webhook URL (`https://hooks.slack.com/services/...`) into
   `SLACK_WEBHOOK_URL` in Vercel (Production + Preview). Server-only: never
   prefix it with `NEXT_PUBLIC_`.

The chat route uses Slack when `SLACK_WEBHOOK_URL` is set, and only falls back to
Telegram when it is not.

## 3. Telegram (chat to a phone)

1. In Telegram, open @BotFather, send `/newbot`, follow the prompts. It gives you
   a token. Set it as `TELEGRAM_BOT_TOKEN`.
2. Open a chat with the new bot and press Start (or add the bot to a group and
   write a message there).
3. Get the chat id: open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a
   browser (replace `<TOKEN>`), find `"chat":{"id":...}` and copy that number.
   Set it as `TELEGRAM_CHAT_ID`. Group ids are negative numbers; keep the minus.
4. Both are server-only variables. Never use `NEXT_PUBLIC_`.

### Two bots: production and dev

Production uses @kerrimbot. Vercel Preview and local development use a separate
dev bot (create a second one with @BotFather). The bot is chosen only by
environment variables, like the form key (default plus override):

| variable | Production (Vercel Production) | Dev (Vercel Preview + local) |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | @kerrimbot token | unset |
| `TELEGRAM_CHAT_ID` | Kerim's chat id | unset |
| `TELEGRAM_BOT_TOKEN_OVERRIDE` | unset | dev bot token |
| `TELEGRAM_CHAT_ID_OVERRIDE` | unset | dev chat id |

Rule: if `TELEGRAM_BOT_TOKEN_OVERRIDE` is non-empty, the override pair is used
(token plus `TELEGRAM_CHAT_ID_OVERRIDE`) and every message starts with
`[TEST] `. If the override chat id is empty, Telegram counts as not configured:
the dev token is never combined with the production chat id. Otherwise, with
both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` set, the production pair is used
with no prefix. With neither, Telegram is not configured.

Never put the production token in Preview/Development or in `.env.local`.
The production token reference file `.env.vercel-production` exists locally and
is git-ignored; never print or commit its content.

## 4. Upstash (rate limit for the chat)

1. At upstash.com create a Redis database (a region near the site's Vercel region).
2. From its REST API section copy the URL and token into
   `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel.

Without them the chat still works, but limits are counted per server instance
and reset on redeploy. The limits are 5 per minute and 10 per day per client, so
repeated test runs against the real route can hit 429; wait a minute.

## 5. ALLOWED_ORIGINS (preview URLs)

The chat route refuses requests whose `Origin` is not on its list. Production
(`kerimsmailbegovic.ba` and `www`) is built in. For a Vercel preview, set
`ALLOWED_ORIGINS` to a comma-separated list, for example
`https://my-preview-abc.vercel.app,https://other.vercel.app`, then redeploy.
No trailing slash needed.

## 6. Run the checks

Copy `.env.int.example` to `.env.int` and fill in only what you have.

Checks only (nothing is sent; tests without their variables are skipped):

    npx vitest run --project int

Real sends (one `[TEST]` e-mail, one Slack message, one Telegram message, one
chat message through the site):

    INT_SEND=1 CHAT_BASE_URL=https://your-preview.vercel.app npx vitest run --project int

Real browser submit of the form (builds the site with your key, sends one `[TEST]` e-mail; either variable works, the override wins):

    INT_SEND=1 NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE=<key> npx playwright test tests/e2e/i1-form-real.spec.ts

To prove the tests themselves work without any account, run the local stubs:
`node tests/int/selfcheck.mjs` (also `fail` and `plan` as arguments).

### Running the tests

Policy: For now the whole Vercel project (Preview AND Production deployments, incl. kerimsmailbegovic.vercel.app) is the dev environment: both use the dev bot + test inbox via *_OVERRIDE vars. Production = the real domain kerimsmailbegovic.ba only, once it goes live; then remove the *_OVERRIDE vars from Vercel Production and move kerimsmailbegovic.vercel.app into PROD_HOSTS.

| Command | What it does | Sends anything real? |
|---|---|---|
| `npm test` | unit + component + integration (vitest), then all Playwright specs | no; `.int` specs and real-send specs skip without `INT_SEND` |
| `npm run test:unit` / `test:int` / `test:e2e` | one layer at a time | no |
| `npm run test:real` | loads `.env.int`, sets `INT_SEND=1`, checks the guard, then runs `.int` and the real-send Playwright specs (plus the preview spec when `PREVIEW_URL` is set) | yes: dev bot and test inbox only |

The guard (`tests/_guard/dev-only.ts`) makes a real run against production
impossible: it throws if `VERCEL_ENV=production`, if the production Telegram
pair (`TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`) is in the environment, if the
production form key is set without `NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE`, if the
override token equals the production token, or if the target host is not
localhost, a `kerimsmailbegovic-<name>-ad-ss.vercel.app` preview, or the main
deployment `kerimsmailbegovic.vercel.app` (Vercel is dev for now; `PREVIEW_URL`
and `MAIN_URL` for `test:real`). When the real domain goes live, move
`kerimsmailbegovic.vercel.app` into `PROD_HOSTS`. A refusal
is a failure, never a silent skip.

### What each result means

| Test | If it fails |
|---|---|
| I1.01 key looks valid (tests `WEB3FORMS_KEY`, else the override, else the default) | the key is not a UUID: copy it again from the e-mail Web3Forms sent |
| I1.02 submits a test initiative | key rejected or wrong; "SETUP FINDING" means the plan does not allow server-side submissions (expected on free plans; rely on I1.09) |
| I1.03 Slack webhook URL format | `SLACK_WEBHOOK_URL` is not a `https://hooks.slack.com/services/...` URL |
| I1.04 Slack accepts a test message | webhook revoked or the app removed from the channel; create a new webhook |
| I1.05 Telegram bot token valid | token mistyped or revoked; ask @BotFather |
| I1.06 Telegram delivers | the bot has not been started in that chat, or the chat id is wrong |
| I1.07 site route delivers end to end | 403: the site's address is not in `ALLOWED_ORIGINS`; 429: rate limit; 502/503: no working Slack or Telegram on that deployment |
| I1.08 route refuses cross-site | the origin check is not working: treat as a security problem |
| I1.09 real form submit | the form did not reach Web3Forms or the page did not land on `/hvala?ref=INI-...`; skipped with a captcha reason when hCaptcha is on (use a key with captcha off for this run, or submit by hand) |

Messages sent by these tests start with `[TEST]` and contain no personal data.
