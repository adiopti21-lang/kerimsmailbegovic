# sec-hardening-v2 — test-first requirements

Base: `origin/Motion-Chat-Forma-V2-SemifinalVersion` @ c791aec · branch `sec-hardening-v2`.
Method: every requirement is an `it()` block. Tests are written first, then frozen. Each workstream
owns its files exclusively and its test file decides "done". The root test runs once on the Vercel preview.

```
                ┌──────────────────────────────────────────────────────┐
                │ ROOT  tests/root.test.mjs  (BASE_URL = Vercel preview) │
                │ done = every W* behaviour holds on the real deploy     │
                └───────────────────────────┬──────────────────────────┘
   ┌──────────┬──────────┬──────────────────┼──────────┬──────────┬──────────┐
┌──┴───────┐┌─┴────────┐┌┴─────────┐┌───────┴──┐┌──────┴───┐┌─────┴────┐
│W1 headers││W2 chat   ││W3 form   ││W4 hygiene││W5 deps   ││W6 content│
│next.     ││route.ts  ││Inicija-  ││.gitignore││package.  ││content/  │
│config.mjs││lib/rate- ││tivaForm  ││.vercel-  ││json +lock││site.ts   │
│          ││limit.ts  ││.tsx      ││ignore    ││          ││          │
└──────────┘└──────────┘└──────────┘└──────────┘└──────────┘└──────────┘
┌──────────────────────────────────────────────────────────────────────┐
│ INTEGRATION (not a workstream): tests/** (frozen) · tests/_harness/**  │
│ · README env section · merge · guards · preview deploy · root run     │
└──────────────────────────────────────────────────────────────────────┘
```

## Overview

| id | title | test file | owns | depends on |
|---|---|---|---|---|
| W1 | Security headers + image hosts | `tests/w1-headers.test.mjs` | `next.config.mjs` | — |
| W2 | Chat API guards + shared rate limit | `tests/w2-chat.test.mjs` | `app/api/chat/route.ts`, `lib/ratelimit.ts` (new) | — |
| W3 | Form key, consent, captcha | `tests/w3-form.test.mjs` | `components/InicijativaForm.tsx` | — |
| W4 | Repo + upload hygiene | `tests/w4-hygiene.test.mjs` | `.gitignore`, `.vercelignore` (new), `.claude/` index | — |
| W5 | Dependency advisories | `tests/w5-deps.test.mjs` | `package.json`, `package-lock.json` | — |
| W6 | Intro separator leftovers | `tests/w6-content.test.mjs` | `content/site.ts` | — |

All six can be worked in parallel. The only coupling is the CSP contract (W1 must allow the hosts W3 loads), and it is frozen below.

## Rules

| # | rule |
|---|---|
| T1 | Tests first. Each test file is written before its implementation and is assumed red; the first run is the green attempt. |
| T2 | Tests are frozen: the sha256 of every test file is pinned in the table at the end. Implementing a workstream never edits a test file. A wrong test = stop and fix it in the integration step, re-pin. |
| T3 | One workstream edits only the files in its "owns" column. |
| T4 | Done for a workstream = `tests/run.sh tests/wN-*.test.mjs` green AND guards green. |
| T5 | Guards (after every merge): `npx tsc --noEmit` and `npm run build`. (`next lint` has no ESLint config in this repo, so it is not a guard.) |
| T6 | Below the root, nothing calls a real outside service: Slack, Upstash and Web3Forms are local stubs. The real services are touched only by the root run on the preview. |
| T7 | Commit at every green workstream. Commit messages say what changed in the code. |

## Test harness (integration-owned, written once with the tests)

| piece | what it does |
|---|---|
| Runner | `@playwright/test` 1.65 (latest), bundled headless Chromium, one browser context (= new tab) per test, one screenshot per test into `report/shots/<id>.png`. Specs live in `tests/e2e/wN-*.spec.ts`; titles start with the req id (`W2.03 …`). Run: `npx playwright test tests/e2e/wN-*.spec.ts`. This supersedes the `node --test` / `tests/run.sh` wording below. |
| `tests/run.sh <files…>` | builds once (`next build`, cached by git tree hash), starts the stubs and `next start -p 3102` with stub env, runs `node --test <files>`, tears everything down (also on failure). |
| `tests/_harness/stubs.mjs` | Slack webhook stub on `:3103` (records POST bodies, exposes `GET /_log`); Upstash REST stub on `:3104` (`/pipeline`, `INCR`, `EXPIRE`, `TTL`, `FLUSHALL` in memory). |
| Stub env | `SLACK_WEBHOOK_URL=http://127.0.0.1:3103/slack` · `UPSTASH_REDIS_REST_URL=http://127.0.0.1:3104` · `UPSTASH_REDIS_REST_TOKEN=test` · `ALLOWED_ORIGINS=http://127.0.0.1:3102` · `NEXT_PUBLIC_WEB3FORMS_KEY=test-key` |
| Web3Forms stub | inside browser tests: `page.route("https://api.web3forms.com/**")` records the form payload and returns `{success:true}`; `https://web3forms.com/client/script.js` is served as a stub that renders a fake `.h-captcha` and exposes `window.__solveCaptcha()`. |
| Reset | each `it()` that counts requests calls `FLUSHALL` on the Upstash stub and `DELETE /_log` on the Slack stub first. |

---

### W1 Security headers + image hosts

Owns `next.config.mjs`. Test: `tests/w1-headers.test.mjs` (HTTP against `:3102` plus importing `next.config.mjs` for the dev-mode branch).

| it() | asserts |
|---|---|
| `sets CSP equal to the contract on /` | `content-security-policy` on `GET /` equals the contract below (whitespace-normalised, directive order ignored) |
| `sets CSP on /hvala and on /api/chat` | same header on both routes |
| `denies framing` | `x-frame-options: DENY` and CSP contains `frame-ancestors 'none'` |
| `sets referrer and nosniff` | `referrer-policy: strict-origin-when-cross-origin`, `x-content-type-options: nosniff` |
| `sets HSTS in production` | `strict-transport-security: max-age=63072000; includeSubDomains` on `next start` |
| `sets permissions policy` | `permissions-policy: camera=(), microphone=(), geolocation=()` |
| `adds unsafe-eval only in development` | `headers()` from the imported config, called with `NODE_ENV=development`, has `'unsafe-eval'` in script-src; with `production` it does not |
| `no wildcard remote image host` | `images.remotePatterns` is absent or holds no `hostname: "**"` / `"*"`; `images.qualities` still `[75, 82, 85, 90]` |
| `optimizer refuses a foreign host` | `GET /_next/image?url=https%3A%2F%2Fexample.com%2Fa.png&w=64&q=75` → status 400 |

Expected red now: `content-security-policy` header missing.

### W2 Chat API guards + shared rate limit

Owns `app/api/chat/route.ts`, `lib/ratelimit.ts` (new). Test: `tests/w2-chat.test.mjs` (HTTP against `:3102`, Slack + Upstash stubs).
A valid request below = `POST /api/chat`, `Content-Type: application/json`, `Origin: http://127.0.0.1:3102`, body `{name, contact, neighbourhood, message}` with a 20-char message (field names as the widget sends them today).

| it() | asserts |
|---|---|
| `accepts a valid request and relays it` | 200; the Slack stub log has 1 entry containing the message |
| `rejects non-JSON content type` | `Content-Type: text/plain` → 415; Slack log empty |
| `rejects a foreign origin` | `Origin: https://evil.example` → 403; Slack log empty |
| `rejects a missing origin` | no `Origin` header → 403 |
| `accepts origins from ALLOWED_ORIGINS` | origin listed in the env var → 200 |
| `rejects a body over 16 KB by header` | `Content-Length: 20000` → 413 |
| `rejects a body over 16 KB without a length header` | 20 KB chunked body → 413, parser never sees it |
| `keeps the 5–4000 character rule` | 4-char message → 400; 4001-char → 400 |
| `limits 5 per minute per client` | 6th valid request with the same `x-real-ip` → 429 |
| `ignores a spoofed X-Forwarded-For` | 6 requests with the same `x-real-ip` and a different random `X-Forwarded-For` each → 6th is 429 |
| `limits 10 per day per client` | stub clock: 11th request within 24 h (minute windows reset via Upstash stub `TTL` expiry) → 429 |
| `stores counters in Upstash when configured` | after 1 request the Upstash stub holds a key containing the client IP with count 1 |
| `falls back to memory without Upstash` | second server instance started without `UPSTASH_*` still returns 429 on the 6th request |
| `logs only the error message` | Slack stub set to return 500: server stderr line for the failure contains the message and no `at ` stack line and no `[object` dump |
| `writes no message log in production` | after a valid request under `next start`, no `.messages/*.jsonl` file is created or grows |

Expected red now: `text/plain` request → 200 instead of 415.

### W3 Form key, consent, captcha

Owns `components/InicijativaForm.tsx`. Test: `tests/w3-form.test.mjs` (browser, Web3Forms routed to the stub).

| it() | asserts |
|---|---|
| `sends the key from NEXT_PUBLIC_WEB3FORMS_KEY` | submitted payload `access_key === "test-key"`; source has no `OVDJE_CE_KORISNIK_UBACITI_KLJUC` |
| `shows unavailable state without a key` | server built without the key: form shows a visible "not available" message and the submit button is disabled; no request on click |
| `blocks submit without consent` | GDPR box unticked → no request; a visible error next to the box |
| `sends the real consent value` | ticked → payload `"GDPR saglasnost" === "Da"`; the payload is never sent with `"Da"` when unticked |
| `renders the captcha` | an element `.h-captcha[data-captcha="true"]` exists; the Web3Forms script is requested exactly once |
| `blocks submit until captcha solved` | unsolved → no request; after `window.__solveCaptcha()` → request sent |
| `drops honeypot submissions silently` | `botcheck` filled → no request, UI shows the normal success path |
| `keeps the reference and thank-you flow` | success → navigates to `/hvala?ref=INI-YYMMDD-XXXX` (regex `^INI-\d{6}-[A-Z0-9]{4}$`) and the page shows that ref; payload carries the same ref |

Expected red now: payload `access_key` is the placeholder, not `test-key`.

### W4 Repo + upload hygiene

Owns `.gitignore`, `.vercelignore` (new), git index entries under `.claude/`. Test: `tests/w4-hygiene.test.mjs` (git + filesystem, no server).

| it() | asserts |
|---|---|
| `tracks no python caches or coverage files` | `git ls-files .claude` has no `__pycache__/`, `.pyc`, `.coverage`, `coverage-*.json` |
| `keeps the untracked files on disk` | the four files removed from the index still exist on disk |
| `ignores them going forward` | `git check-ignore` matches `x/__pycache__/a.pyc`, `x/.coverage`, `x/coverage-ui.json` |
| `excludes local artefacts from Vercel uploads` | `.vercelignore` lists `.messages/`, `.dev.log`, `.shots/`, `scripts/shots/`, `.claude/` |

Expected red now: `git ls-files` lists `.claude/skills/ui-styling/scripts/.coverage`.

### W5 Dependency advisories

Owns `package.json`, `package-lock.json`. Test: `tests/w5-deps.test.mjs` (no server).

| it() | asserts |
|---|---|
| `has no high or critical production advisories` | `npm audit --omit=dev --json` → `metadata.vulnerabilities.high + critical === 0` |
| `stays on the same majors` | `next` major 15, `react`/`react-dom` major 19 in the lockfile |
| `adds no dependencies` | dependency + devDependency name sets equal the list at c791aec plus `@playwright/test` |

Expected red now: unknown until the first run (may be green on arrival; then W5 is done with no change).

### W6 Intro separator leftovers

Owns `content/site.ts`. Test: `tests/w6-content.test.mjs` (HTML of `GET /` from `:3102`).

| it() | asserts |
|---|---|
| `caption has one separator between parts` | rendered `introCaption` text === `Kerim Smailbegović · Općina Stari Grad` |
| `tiers have no dangling separators` | rendered `introTiers` text === `Općina Stari Grad` (no leading/trailing `·`) |
| `privacy notice and bio unchanged` | `git diff c791aec -- content/site.ts` touches only the `introCaption` and `introTiers` lines |

Expected red now: caption renders `Kerim Smailbegović · · · Općina Stari Grad`.
Owner check before freezing: confirm the `· · ·` is a leftover and not a deliberate animation beat.

---

## Root — preview deploy

Test: `BASE_URL=https://<preview>.vercel.app node --test tests/root.test.mjs`. Runs once, after all six are green and merged, against the real Vercel preview with real env vars.

| it() | asserts |
|---|---|
| `serves the security headers` | CSP, X-Frame-Options, Referrer-Policy, nosniff, HSTS, Permissions-Policy on `/` |
| `chat refuses cross-site posts` | `text/plain` → 415, foreign Origin → 403 |
| `chat rate-limits through the shared store` | 6 requests in a minute → 429 on the 6th (Upstash configured on Vercel) |
| `chat delivers one real message` | one valid request → 200; owner confirms arrival in Slack and Telegram (manual tick, last line of output) |
| `form loads captcha and blocks unticked consent` | browser: `.h-captcha` present; unticked submit sends nothing |
| `intro text is clean` | caption and tiers as in W6 |

## Frozen CSP contract (W1 implements, W3 relies on it)

```
default-src 'self';
script-src 'self' 'unsafe-inline' https://web3forms.com https://js.hcaptcha.com https://hcaptcha.com https://*.hcaptcha.com;
style-src 'self' 'unsafe-inline' https://hcaptcha.com https://*.hcaptcha.com;
img-src 'self' data: blob: https://*.hcaptcha.com;
font-src 'self' data:;
connect-src 'self' https://api.web3forms.com https://hcaptcha.com https://*.hcaptcha.com;
frame-src https://hcaptcha.com https://*.hcaptcha.com;
worker-src 'self' blob:;
form-action 'self' https://api.web3forms.com;
frame-ancestors 'none'; base-uri 'self'; object-src 'none'
```
Development adds `'unsafe-eval'` to `script-src` and uses `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN` (so `/preview` can frame `/`); `/preview` returns 404 in production.

## New env vars (README section written at integration)

`NEXT_PUBLIC_WEB3FORMS_KEY` · `UPSTASH_REDIS_REST_URL` · `UPSTASH_REDIS_REST_TOKEN` · `ALLOWED_ORIGINS`

## Owner-only (outside the tests)

| item | action |
|---|---|
| `public/Podnesene Inicijative.docx`, `public/spisak-inicijativa.pdf` | check by hand for citizens' personal data; removal and history cleaning only with the owner's OK |
| Web3Forms account | real key, recipient mailbox, enable hCaptcha and a domain restriction |
| Privacy notice | approve the text and the 12-month retention before launch |
| Vercel `ad-ss/kerimsmailbegovic` | set the env vars above; Slack/Telegram vars server-only |
| Chat purpose | confirm a human relay (not AI) is intended |

## Test file hashes (filled when the tests are frozen)

| file | sha256 |
|---|---|
| `tests/w1-headers.test.mjs` | — |
| `tests/w2-chat.test.mjs` | — |
| `tests/w3-form.test.mjs` | — |
| `tests/w4-hygiene.test.mjs` | — |
| `tests/w5-deps.test.mjs` | — |
| `tests/w6-content.test.mjs` | — |
| `tests/root.test.mjs` | — |

---

# Round 2 — unit + integration tests (red → green → refactor)

Runs after round 1 is merged. Runner: Vitest 5 (`vitest run`), jsdom + Testing Library for the form component.
Packages added by the integration step: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@vitejs/plugin-react` (W5's allowed list grows by these five).
Each cycle is three commits: tests (red) → implementation (green) → refactor (still green, browser tests still green).
Red proof: each test file is first run against the round-1 code with the target module missing or the behaviour reverted, and the failing line is recorded.

| id | test files | refactor target (new module, pure, injectable) | key cases |
|---|---|---|---|
| U1 | `tests/unit/u1-security-headers.test.ts` | `lib/security-headers.mjs`: `buildCsp(env)`, `securityHeaders(env)`; `next.config.mjs` imports it | CSP == contract in prod · dev adds `unsafe-eval` only there · HSTS only prod · no duplicate directive · every contract host present once · no wildcard image host |
| U2 | `tests/unit/u2-chat-guards.test.ts`, `tests/unit/u2-ratelimit.test.ts`, `tests/integration/u2-chat-route.test.ts` | `lib/chat/guards.ts`: `clientIp(headers)`, `isAllowedOrigin(origin, env)`, `readCappedJson(req, max)`; `lib/ratelimit.ts` takes `{now, fetch}` | IP precedence, XFF never used · origin allowlist incl. env list and dev localhost · body cap with and without length header · 5/min and 10/day with a fake clock, window reset · Upstash commands + auth header via mocked fetch · Upstash error → memory fallback · route `POST(new Request)` → 200/400/403/413/415/429 with Slack fetch mocked · logs carry message only |
| U3 | `tests/unit/u3-inicijativa-payload.test.ts`, `tests/component/u3-form.test.tsx` | `lib/inicijativa/payload.ts`: `makeRef(date, rand)`, `buildPayload(form, key)`, `validate(form)`, `resolveFormKey(env)` | key routing: `NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE` non-empty → used + subject prefixed `[TEST]`; else `NEXT_PUBLIC_WEB3FORMS_KEY`; neither → unavailable (same on Vercel and local, env only) · ref format `INI-YYMMDD-XXXX` · consent `Da`/`Ne` from the box · payload never contains the placeholder · component: unticked → no fetch + error · no key → disabled · captcha unsolved → blocked · honeypot → no fetch + success path |
| U4 | `tests/unit/u4-repo-policy.test.ts` | `scripts/check-repo-hygiene.mjs` (exit 1 + list on violation), reused by the W4 browser test | no tracked cache/coverage file anywhere in the repo · ignore rules match · `.vercelignore` entries present |
| U5 | `tests/unit/u5-deps-policy.test.ts` | `scripts/check-deps.mjs` + `tests/fixtures/allowed-deps.json`, reused by the W5 browser test | allowed names only · majors next 15 / react 19 · postcss resolved under next ≥ 8.5.23 · audit gate (tagged slow) |
| U6 | `tests/unit/u6-site-content.test.ts` | none (content only) | `introCaption` / `introTiers` exact · no `· ·` and no leading/trailing `·` in any `intro*` field |
