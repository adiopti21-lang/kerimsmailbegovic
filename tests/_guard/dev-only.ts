/* Real-send tests may only ever reach the dev bot, the test inbox, localhost
   or a Vercel preview. Everything here throws; a misconfigured real run must
   fail loudly, never skip. No imports beyond node: so it also runs under
   `node --experimental-strip-types`. Never prints a secret. */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type GuardEnv = Record<string, string | undefined>;

const PREVIEW_HOST = /^kerimsmailbegovic-[a-z0-9-]+-ad-ss\.vercel\.app$/;
/* Real domain (not live yet). For now the whole Vercel project (Preview AND Production deployments, incl. kerimsmailbegovic.vercel.app) is the dev environment: both use the dev bot + test inbox via *_OVERRIDE vars. Production = the real domain kerimsmailbegovic.ba only, once it goes live; then remove the *_OVERRIDE vars from Vercel Production and move kerimsmailbegovic.vercel.app into PROD_HOSTS. */
export const PROD_HOSTS = ["kerimsmailbegovic.ba", "www.kerimsmailbegovic.ba"];
const MAIN_HOST = "kerimsmailbegovic.vercel.app";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const refuse = (what: string): never => {
  throw new Error(`refusing to run real-send tests against production: ${what}`);
};

/** Local or preview hosts only; production and anything unknown throw. */
export function assertDevTarget(url: string): void {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return refuse(`unparseable URL`);
  }
  const host = u.hostname.toLowerCase();
  if (PROD_HOSTS.includes(host)) return refuse(host);
  if (LOCAL_HOSTS.has(host)) return;
  if (u.protocol === "https:" && (host === MAIN_HOST || PREVIEW_HOST.test(host))) return;
  refuse(host);
}

const clean = (v: string | undefined) => (v ?? "").trim();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/* Repo root = cwd (npm scripts, vitest, playwright and scripts/test-real.sh all run there). */
export const PROD_ENV_FILE = join(process.cwd(), ".env.vercel-production");

/** sha256 of the prod Telegram token in the git-ignored prod env file, or null. */
export function prodTokenHash(file: string = PROD_ENV_FILE): string | null {
  if (!existsSync(file)) return null;
  const line = readFileSync(file, "utf8").split(/\r?\n/).find((l) => /^\s*(export\s+)?TELEGRAM_BOT_TOKEN\s*=/.test(l));
  if (!line) return null;
  const value = line.slice(line.indexOf("=") + 1).trim().replace(/^(["'])(.*)\1$/, "$2").trim();
  return value ? sha(value) : null;
}

/** The environment must hold dev credentials only. */
export function assertDevCredentials(env: GuardEnv, prodFile: string = PROD_ENV_FILE): void {
  if (clean(env.VERCEL_ENV) === "production") refuse("VERCEL_ENV=production");
  if (clean(env.TELEGRAM_BOT_TOKEN) || clean(env.TELEGRAM_CHAT_ID)) {
    refuse("the production Telegram bot (TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID) is set");
  }
  if (clean(env.NEXT_PUBLIC_WEB3FORMS_KEY) && !clean(env.NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE)) {
    refuse("production form key set without NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE");
  }
  const override = clean(env.TELEGRAM_BOT_TOKEN_OVERRIDE);
  const prod = override ? prodTokenHash(prodFile) : null;
  if (prod && sha(override) === prod) refuse("TELEGRAM_BOT_TOKEN_OVERRIDE is the production bot token");
}

/** True only when INT_SEND=1 AND every guard passes (which throws otherwise). */
export function realSendAllowed(env: GuardEnv): boolean {
  if (clean(env.INT_SEND) !== "1") return false;
  assertDevCredentials(env);
  return true;
}
