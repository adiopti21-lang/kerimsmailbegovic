import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ORIGIN = "https://kerimsmailbegovic.ba";
const PROD_URL = "https://api.telegram.org/botprod-token/sendMessage";
const DEV_URL = "https://api.telegram.org/botdev-token/sendMessage";

type Handler = (req: Request) => Promise<Response>;
let POST: Handler;
let tg: ReturnType<typeof vi.fn>;
let errSpy: ReturnType<typeof vi.spyOn>;

const req = () =>
  new Request("http://localhost:3002/api/chat", {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/json", "x-real-ip": "10.0.0.2" },
    body: JSON.stringify({ message: "Kada će biti popravljena ulica?", name: "Amra" }),
  });

const sentBody = () => JSON.parse(tg.mock.calls[0][1].body);

beforeEach(async () => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.stubEnv("NODE_ENV", "production");
  for (const k of [
    "SLACK_WEBHOOK_URL", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID",
    "TELEGRAM_BOT_TOKEN_OVERRIDE", "TELEGRAM_CHAT_ID_OVERRIDE",
    "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "ALLOWED_ORIGINS",
  ]) vi.stubEnv(k, "");
  tg = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", tg);
  errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  ({ POST } = (await import("@/app/api/chat/route")) as { POST: Handler });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  errSpy.mockRestore();
});

describe("POST /api/chat — Telegram bot selection", () => {
  it("override pair: dev bot, dev chat, [TEST] prefix", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "prod-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "111");
    vi.stubEnv("TELEGRAM_BOT_TOKEN_OVERRIDE", "dev-token");
    vi.stubEnv("TELEGRAM_CHAT_ID_OVERRIDE", "222");
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(tg).toHaveBeenCalledTimes(1);
    expect(tg.mock.calls[0][0]).toBe(DEV_URL);
    expect(sentBody().chat_id).toBe("222");
    expect(sentBody().text.startsWith("[TEST] ")).toBe(true);
  });

  it("prod pair: prod bot, prod chat, no prefix", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "prod-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "111");
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(tg.mock.calls[0][0]).toBe(PROD_URL);
    expect(sentBody().chat_id).toBe("111");
    expect(sentBody().text).not.toContain("[TEST]");
  });

  it("override token without override chat id: 503 and no call to the prod bot", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "prod-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "111");
    vi.stubEnv("TELEGRAM_BOT_TOKEN_OVERRIDE", "dev-token");
    const res = await POST(req());
    expect(res.status).toBe(503);
    expect(tg).not.toHaveBeenCalled();
  });
});
