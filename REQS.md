# sec-hardening-v2 — requirements

Base: `origin/Motion-Chat-Forma-V2-SemifinalVersion` @ c791aec. Branch `sec-hardening-v2`.
Each lane owns its files exclusively. No two lanes touch the same file, so all lanes run in parallel.
Shared contract (the only cross-lane coupling) is listed at the end.

## L1 — HTTP headers + image hosts · owns `next.config.mjs`

| id | requirement | done-check |
|---|---|---|
| R1.1 | `headers()` for `/:path*` sets `Content-Security-Policy` per the contract below | `curl -sI localhost:3002/` shows the header |
| R1.2 | `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'` | same |
| R1.3 | `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff` | same |
| R1.4 | `Strict-Transport-Security: max-age=63072000; includeSubDomains` (production only) | same, on `next start` |
| R1.5 | `Permissions-Policy: camera=(), microphone=(), geolocation=()` | same |
| R1.6 | `images.remotePatterns` no longer `https://**`: remove it (no remote images are used) or list exact hosts; keep `qualities` | `npm run build` passes, all images render |
| R1.7 | Dev mode only: CSP adds `'unsafe-eval'` so `next dev` works | `npm run dev` page loads, 0 CSP errors in console |

## L2 — chat API · owns `app/api/chat/route.ts` (+ new `lib/ratelimit.ts`)

| id | requirement | done-check |
|---|---|---|
| R2.1 | Client IP from `x-real-ip` / `x-vercel-forwarded-for` (set by Vercel), never the first value of `X-Forwarded-For` | spoofed XFF does not reset the limit |
| R2.2 | Rate limit store: Upstash Redis via REST `fetch` (no new npm dependency) when `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` are set; in-memory fallback otherwise. Limits unchanged: 5/min, 10/24 h per IP | 6th message in a minute → 429 |
| R2.3 | `Content-Type` must be `application/json`, else 415 | `curl -H 'Content-Type: text/plain'` → 415 |
| R2.4 | `Origin` must be in the allowlist: `https://kerimsmailbegovic.ba`, `https://www.kerimsmailbegovic.ba`, entries in env `ALLOWED_ORIGINS` (comma list, for Vercel previews), `http://localhost:3002` in dev. Else 403 | foreign Origin → 403 |
| R2.5 | Body cap 16 KB: reject on `Content-Length` > 16384 (413) and read body as text with the same cap before `JSON.parse` | 20 KB body → 413 |
| R2.6 | Logs carry `err.message` only, never the whole error object (old lines ~255, ~302) | grep shows no `console.error(err)` |
| R2.7 | Dev JSONL message log stays behind `NODE_ENV !== "production"` (verify, keep) | code read |
| R2.8 | Existing 5–4000 char message validation stays; widget flow still works | widget send in dev → 200 |

## L3 — initiative form · owns `components/InicijativaForm.tsx`

| id | requirement | done-check |
|---|---|---|
| R3.1 | Web3Forms key read from `process.env.NEXT_PUBLIC_WEB3FORMS_KEY`; placeholder removed. Missing key → form shows a clear "not available" state instead of failing on submit | build without the env shows that state |
| R3.2 | GDPR field sent as `f.get("gdpr") ? "Da" : "Ne"`; submit blocked in JS (not only HTML `required`) when unticked, with a visible message | unticked submit sends nothing |
| R3.3 | hCaptcha through Web3Forms: `<div class="h-captcha" data-captcha="true">` + script `https://web3forms.com/client/script.js` loaded once; submit blocked until solved | widget renders in dev |
| R3.4 | Honeypot `botcheck` filled → drop silently on the client (fake success, no request) | filled honeypot → no network call |
| R3.5 | `INI-YYMMDD-XXXX` reference and `/hvala?ref=` redirect unchanged | submit with test key → `/hvala` shows ref |

## L4 — repo hygiene · owns `.gitignore`, `.vercelignore` (new), index entries under `.claude/`

| id | requirement | done-check |
|---|---|---|
| R4.1 | `git rm --cached` every tracked `__pycache__/`, `*.pyc`, `.coverage`, `coverage-*.json` under `.claude/` (files stay on disk) | `git ls-files .claude \| grep -E 'pycache\|coverage'` empty |
| R4.2 | `.gitignore` gains `__pycache__/`, `*.pyc`, `.coverage`, `coverage-*.json` | same check after re-running tests |
| R4.3 | `.vercelignore` lists `.messages/`, `.dev.log`, `.shots/`, `scripts/shots/`, `.claude/` | file exists |

## L5 — dependencies · owns `package.json`, `package-lock.json`

| id | requirement | done-check |
|---|---|---|
| R5.1 | `npm audit --omit=dev` run; `next` and `react`/`react-dom` bumped to the latest patch in their current minor if any advisory applies | `npm audit --omit=dev` 0 high/critical |
| R5.2 | No new dependencies (L2 uses REST, L3 uses Web3Forms' script) | diff of package.json |

## L6 — content leftovers · owns `content/site.ts`

| id | requirement | done-check |
|---|---|---|
| R6.1 | Remove dangling separators in `introCaption` and `introTiers` | intro text has no orphan separators |
| R6.2 | Do NOT touch the privacy notice (draft, owner approval pending) or the bio party line (intended) | diff touches only R6.1 lines |

## Shared contract

CSP (L1) must allow what L2/L3 use:

```
default-src 'self';
script-src 'self' 'unsafe-inline' https://web3forms.com https://js.hcaptcha.com https://*.hcaptcha.com;
style-src 'self' 'unsafe-inline' https://*.hcaptcha.com;
img-src 'self' data: blob: https://*.hcaptcha.com;
font-src 'self' data:;
connect-src 'self' https://api.web3forms.com https://*.hcaptcha.com;
frame-src https://*.hcaptcha.com;
worker-src 'self' blob:;
form-action 'self' https://api.web3forms.com;
frame-ancestors 'none'; base-uri 'self'; object-src 'none'
```

Env vars introduced (documented in README by main at merge): `NEXT_PUBLIC_WEB3FORMS_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ALLOWED_ORIGINS`.

## Owner-only (not code, not lanes)

| item | action |
|---|---|
| `public/Podnesene Inicijative.docx`, `public/spisak-inicijativa.pdf` | check by hand for citizens' personal data; removal + history clean only with owner OK |
| Web3Forms account | real key, recipient mailbox, enable hCaptcha + domain restriction |
| Privacy notice | approve text + 12-month retention before launch |
| Vercel `ad-ss/kerimsmailbegovic` | set the env vars above; Slack/Telegram vars server-only |
| Production tests | one chat message to Slack and Telegram; full form flow → mail with `INI-…` → `/hvala?ref=` |
| Chat purpose | confirm a human relay (not AI) is intended |
