/* One place that reads the environment for the .int tests.

   Every test here talks to a REAL external service, so each one is gated:
   - credential-only checks (key format, getMe) need just their variables;
   - anything that SENDS a message needs its variables AND INT_SEND=1.
   Without the variables a test is skipped, never failed.

   Variables are read from the process environment, and from .env.int in the
   repo root when that file exists (real environment wins). */

import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolveTelegram } from "../../lib/chat/telegram-env";
import { assertDevCredentials, assertDevTarget } from "../_guard/dev-only";

const envFile = fileURLToPath(new URL("../../.env.int", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

export type Gate = { skip: boolean; reason: string };

const open: Gate = { skip: false, reason: "" };

/** Gate for read-only checks: skipped unless every named variable is set. */
export function need(...names: string[]): Gate {
  const missing = names.filter((n) => !env(n));
  return missing.length
    ? { skip: true, reason: `needs ${missing.join(", ")}` }
    : open;
}

/** True when the operator explicitly allowed tests that send real messages. */
export function sendAllowed(): boolean {
  return env("INT_SEND") === "1";
}

/** Gate for tests that SEND: the variables AND INT_SEND=1. */
export function canSend(...names: string[]): Gate {
  const g = need(...names);
  if (g.skip) return g;
  if (sendAllowed()) {
    // Real sends: refuse (throw) unless this is a dev environment.
    assertDevCredentials(process.env);
    const base = env("CHAT_BASE_URL");
    if (base) assertDevTarget(base);
  }
  return sendAllowed() ? open : { skip: true, reason: "sends a real message, needs INT_SEND=1" };
}

/** Test title, with the skip reason appended when the gate is closed. */
export function title(id: string, text: string, gate: Gate): string {
  return gate.skip ? `${id} ${text} [skipped: ${gate.reason}]` : `${id} ${text}`;
}

/* Endpoints, overridable so the tests can be proven against local stubs. */
export const endpoints = {
  web3forms: () => env("WEB3FORMS_URL") || "https://api.web3forms.com/submit",
  telegram: () => (env("TELEGRAM_API") || "https://api.telegram.org").replace(/\/+$/, ""),
  slack: () => env("SLACK_WEBHOOK_URL"),
  chatBase: () => env("CHAT_BASE_URL").replace(/\/+$/, ""),
};

/** Loopback URLs are accepted by the format checks only when INT_ALLOW_LOCAL=1. */
export function allowLocal(): boolean {
  return env("INT_ALLOW_LOCAL") === "1";
}

/** The Telegram bot the site would use with the current environment
    (override pair = dev bot, else the production pair), or null. */
export function telegramBot() {
  return resolveTelegram(process.env);
}

/** Every message sent by these tests starts with this marker. */
export const TEST_TAG = "[TEST]";

/** Name of the variable holding the Web3Forms key to test: WEB3FORMS_KEY, else
    the site's override (wins over the default there too), else the site's default. */
export function web3formsKeyVar(): string {
  return ["WEB3FORMS_KEY", "NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE", "NEXT_PUBLIC_WEB3FORMS_KEY"].find((n) => env(n)) ?? "WEB3FORMS_KEY";
}

export type Reply = { status: number; text: string; json: any };

/** The one fetch helper: never throws on HTTP or network errors, parses JSON when it can. */
export async function call(url: string, init: RequestInit = {}): Promise<Reply> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
    const text = await res.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, text, json };
  } catch (err) {
    return { status: 0, text: `network error: ${err instanceof Error ? err.message : String(err)}`, json: null };
  }
}

/** POST a JSON body. */
export const postJson = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  call(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
