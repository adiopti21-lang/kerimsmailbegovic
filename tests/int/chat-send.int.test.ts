import { describe, expect, it } from "vitest";
import { allowLocal, canSend, endpoints, env, need, title, TEST_TAG } from "./_env";

/* The chat relay (app/api/chat/route.ts) sends to Slack first, else Telegram.
   These tests check each channel directly, then the site's own route. */

const gSlackUrl = need("SLACK_WEBHOOK_URL");
const gSlackSend = canSend("SLACK_WEBHOOK_URL");
const gTgToken = need("TELEGRAM_BOT_TOKEN");
const gTgSend = canSend("TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID");
const gRoute = canSend("CHAT_BASE_URL");
const gRouteRefuse = need("CHAT_BASE_URL");

const SLACK_URL = /^https:\/\/hooks\.slack\.com\/services\/[A-Z0-9]+\/[A-Z0-9]+\/[A-Za-z0-9]+$/;
const LOCAL_URL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/;

describe("Slack", () => {
  it.skipIf(gSlackUrl.skip)(title("I1.03", "webhook URL format", gSlackUrl), () => {
    const url = endpoints.slack();
    const ok = SLACK_URL.test(url) || (allowLocal() && LOCAL_URL.test(url));
    expect(ok, "SLACK_WEBHOOK_URL must look like https://hooks.slack.com/services/T…/B…/…").toBe(true);
  });

  it.skipIf(gSlackSend.skip)(title("I1.04", "webhook accepts a test message", gSlackSend), async () => {
    const res = await fetch(endpoints.slack(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: `${TEST_TAG} Slack webhook delivery check. No action needed.` }),
    });
    const body = await res.text();
    expect(res.status, `Slack answered HTTP ${res.status}: ${body.slice(0, 80)}`).toBe(200);
    expect(body).toBe("ok");
  });
});

describe("Telegram", () => {
  it.skipIf(gTgToken.skip)(title("I1.05", "bot token valid (getMe)", gTgToken), async () => {
    const res = await fetch(`${endpoints.telegram()}/bot${env("TELEGRAM_BOT_TOKEN")}/getMe`);
    const data = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    expect(data?.ok, `Telegram getMe answered HTTP ${res.status}: ${data?.description ?? "(no description)"}`).toBe(true);
  });

  it.skipIf(gTgSend.skip)(title("I1.06", "delivers a test message", gTgSend), async () => {
    const res = await fetch(`${endpoints.telegram()}/bot${env("TELEGRAM_BOT_TOKEN")}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env("TELEGRAM_CHAT_ID"),
        text: `${TEST_TAG} Telegram delivery check. No action needed.`,
      }),
    });
    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; description?: string; result?: { message_id?: unknown } }
      | null;
    expect(data?.ok, `Telegram sendMessage answered HTTP ${res.status}: ${data?.description ?? "(no description)"}`).toBe(true);
    expect(typeof data?.result?.message_id).toBe("number");
  });
});

describe("site route /api/chat", () => {
  const post = (origin: string) =>
    fetch(`${endpoints.chatBase()}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({
        name: `${TEST_TAG} integration check`,
        message: `${TEST_TAG} End-to-end delivery check through the site route. No action needed.`,
        origin: "int-test",
      }),
    });

  it.skipIf(gRoute.skip)(title("I1.07", "route delivers end to end", gRoute), async () => {
    const res = await post(new URL(endpoints.chatBase()).origin);
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; messageId?: unknown } | null;
    expect(
      res.status,
      `route answered HTTP ${res.status}: ${data?.error ?? "(no error)"} ` +
        `(403 = site origin not in ALLOWED_ORIGINS, 429 = rate limit, 502/503 = no working channel)`
    ).toBe(200);
    expect(data?.ok).toBe(true);
    expect(typeof data?.messageId).toBe("string");
  });

  it.skipIf(gRouteRefuse.skip)(title("I1.08", "route refuses cross-site requests", gRouteRefuse), async () => {
    const res = await post("https://evil.example");
    expect(res.status).toBe(403);
  });
});
