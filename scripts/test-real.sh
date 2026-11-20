#!/usr/bin/env bash
# Real sends: dev Telegram bot + test inbox only. Never prints env values.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "REAL SENDS -> dev bot + test inbox only"

[ -f ./.env.int ] || { echo "refusing: ./.env.int is missing (see .env.int.example)" >&2; exit 1; }
set -a; . ./.env.int; set +a
export INT_SEND=1
[ "${VERCEL_ENV:-}" != "production" ] || { echo "refusing: VERCEL_ENV=production" >&2; exit 1; }

node --experimental-strip-types --no-warnings --input-type=module -e '
import { assertDevCredentials, assertDevTarget } from "./tests/_guard/dev-only.ts";
try {
  assertDevCredentials(process.env);
  for (const n of ["CHAT_BASE_URL", "PREVIEW_URL", "MAIN_URL"]) if (process.env[n]) assertDevTarget(process.env[n]);
} catch (e) { console.error(e.message); process.exit(1); }
'

npx vitest run --project int
npx playwright test tests/e2e/i1-form-real.spec.ts
if [ -n "${PREVIEW_URL:-}" ] && [ -f tests/e2e/i2-preview-real.spec.ts ]; then
  npx playwright test tests/e2e/i2-preview-real.spec.ts
fi
# Main deployment (dev for now): same preview spec against MAIN_URL.
if [ -n "${MAIN_URL:-}" ] && [ -f tests/e2e/i2-preview-real.spec.ts ]; then
  PREVIEW_URL="$MAIN_URL" npx playwright test tests/e2e/i2-preview-real.spec.ts
fi
