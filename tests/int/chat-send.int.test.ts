import { describe, expect, it } from "vitest";
import { allowLocal, call, canSend, endpoints, need, postJson, sendAllowed, telegramBot, title, TEST_TAG, type Gate } from "./_env";

/* The chat relay (app/api/chat/route.ts) sends to Slack first, else Telegram.
   These tests check each channel directly, then the site's own route. */

const gSlackUrl = need("SLACK_WEBHOOK_URL");
const gSlackSend = canSend("SLACK_WEBHOOK_URL");
/* Telegram: the override pair (dev bot) wins over the production pair, as on the site. */
const tg = telegramBot();
const gTgToken: Gate = tg ? { skip: false, reason: "" } : { skip: true, reason: "needs TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID (or the _OVERRIDE pair)" };
const gTgSend: Gate = gTgToken.skip ? gTgToken : sendAllowed() ? gTgToken : { skip: true, reason: "sends a real message, needs INT_SEND=1" };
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
    const res = await postJson(endpoints.slack(), { text: `${TEST_TAG} Slack webhook delivery check. No action needed.` });
    expect(res.status, `Slack answered HTTP ${res.status}: ${res.text.slice(0, 80)}`).toBe(200);
    expect(res.text).toBe("ok");
  });
});

describe("Telegram", () => {
  it.skipIf(gTgToken.skip)(title("I1.05", "bot token valid (getMe)", gTgToken), async () => {
    const res = await call(`${endpoints.telegram()}/bot${tg!.token}/getMe`);
    expect(res.json?.ok, `Telegram getMe answered HTTP ${res.status}: ${res.json?.description ?? res.text.slice(0, 80)}`).toBe(true);
  });

  it.skipIf(gTgSend.skip)(title("I1.06", "delivers a test message", gTgSend), async () => {
    const res = await postJson(`${endpoints.telegram()}/bot${tg!.token}/sendMessage`, {
      chat_id: tg!.chatId,
      text: `${TEST_TAG} Telegram delivery check. No action needed.`,
    });
    expect(res.json?.ok, `Telegram sendMessage answered HTTP ${res.status}: ${res.json?.description ?? res.text.slice(0, 80)}`).toBe(true);
    expect(typeof res.json?.result?.message_id).toBe("number");
  });
});

describe("site route /api/chat", () => {
  const post = (origin: string) =>
    postJson(
      `${endpoints.chatBase()}/api/chat`,
      {
        name: `${TEST_TAG} integration check`,
        message: `${TEST_TAG} End-to-end delivery check through the site route. No action needed.`,
        origin: "int-test",
      },
      { Origin: origin }
    );

  it.skipIf(gRoute.skip)(title("I1.07", "route delivers end to end", gRoute), async () => {
    const res = await post(new URL(endpoints.chatBase()).origin);
    const data = res.json as { ok?: boolean; error?: string; messageId?: unknown } | null;
    expect(
      res.status,
      `route answered HTTP ${res.status}: ${data?.error ?? res.text.slice(0, 80)} ` +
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
