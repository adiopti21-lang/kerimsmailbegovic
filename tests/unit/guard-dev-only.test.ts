import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assertDevCredentials, assertDevTarget, realSendAllowed } from "../_guard/dev-only";

const REFUSE = /refusing to run real-send tests against production/;

describe("assertDevTarget", () => {
  it.each([
    "https://kerimsmailbegovic.ba",
    "https://www.kerimsmailbegovic.ba/",
  ])("refuses production host %s", (url) => {
    expect(() => assertDevTarget(url)).toThrow(REFUSE);
  });

  it.each([
    "https://kerimsmailbegovic.vercel.app/path",
    "http://localhost:3000",
    "http://127.0.0.1:3209/x",
    "http://[::1]:3000",
    "https://kerimsmailbegovic-abc123-ad-ss.vercel.app",
    "https://kerimsmailbegovic-test-suite-ad-ss.vercel.app/",
  ])("accepts dev host %s", (url) => {
    expect(() => assertDevTarget(url)).not.toThrow();
  });

  it.each([
    "https://kerimsmailbegovic.ba.evil.com",
    "https://kerimsmailbegovic-x-ad-ss.vercel.app.evil.com",
    "https://kerimsmailbegovic.vercel.app.evil.com",
    "https://evil-kerimsmailbegovic.vercel.app",
    "http://kerimsmailbegovic.vercel.app",
    "https://evil.com",
    "not a url",
    "",
  ])("refuses look-alike or unknown %s", (url) => {
    expect(() => assertDevTarget(url)).toThrow();
  });
});

describe("assertDevCredentials", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  const prodFile = join(dir, ".env.vercel-production");
  writeFileSync(prodFile, 'TELEGRAM_BOT_TOKEN="123:prod-secret"\nOTHER=1\n');
  const missing = join(dir, "absent");
  const dev = {
    TELEGRAM_BOT_TOKEN_OVERRIDE: "999:dev",
    TELEGRAM_CHAT_ID_OVERRIDE: "42",
    NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "test-key",
  };

  it("passes for a clean dev env", () => {
    expect(() => assertDevCredentials(dev, prodFile)).not.toThrow();
    expect(() => assertDevCredentials({}, missing)).not.toThrow();
  });
  it("throws when VERCEL_ENV=production", () => {
    expect(() => assertDevCredentials({ ...dev, VERCEL_ENV: "production" }, missing)).toThrow();
  });
  it("throws when the prod Telegram bot is present", () => {
    expect(() => assertDevCredentials({ ...dev, TELEGRAM_BOT_TOKEN: "1:x" }, missing)).toThrow();
    expect(() => assertDevCredentials({ ...dev, TELEGRAM_CHAT_ID: "7" }, missing)).toThrow();
  });
  it("throws when the prod form key has no override", () => {
    expect(() => assertDevCredentials({ NEXT_PUBLIC_WEB3FORMS_KEY: "prod" }, missing)).toThrow();
    expect(() => assertDevCredentials({ NEXT_PUBLIC_WEB3FORMS_KEY: "prod", NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "t" }, missing)).not.toThrow();
  });
  it("throws when the override token equals the prod token from the file", () => {
    expect(() => assertDevCredentials({ ...dev, TELEGRAM_BOT_TOKEN_OVERRIDE: "123:prod-secret" }, prodFile)).toThrow();
  });
  it("never leaks the token in the message", () => {
    try {
      assertDevCredentials({ ...dev, TELEGRAM_BOT_TOKEN_OVERRIDE: "123:prod-secret" }, prodFile);
    } catch (e) {
      expect(String(e)).not.toContain("prod-secret");
    }
  });
});

describe("realSendAllowed", () => {
  it("is false without INT_SEND", () => {
    expect(realSendAllowed({})).toBe(false);
  });
  it("is true with INT_SEND=1 and a clean env", () => {
    expect(realSendAllowed({ INT_SEND: "1" })).toBe(true);
  });
  it("throws loudly with INT_SEND=1 and a production env", () => {
    expect(() => realSendAllowed({ INT_SEND: "1", VERCEL_ENV: "production" })).toThrow();
  });
});
