/* One place that reads the environment for the .int tests.

   Every test here talks to a REAL external service, so each one is gated:
   - credential-only checks (key format, getMe) need just their variables;
   - anything that SENDS a message needs its variables AND INT_SEND=1.
   Without the variables a test is skipped, never failed.

   Variables are read from the process environment, and from .env.int in the
   repo root when that file exists (real environment wins). */

import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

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

/** Every message sent by these tests starts with this marker. */
export const TEST_TAG = "[TEST]";
