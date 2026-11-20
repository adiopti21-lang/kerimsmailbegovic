import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const URL_ = "http://localhost:3002/api/chat";
const ORIGIN = "https://kerimsmailbegovic.ba";
const HOOK = "https://hooks.slack.test/services/T000/B000/XXXX";

type Handler = (req: Request) => Promise<Response>;
let POST: Handler;
let slack: ReturnType<typeof vi.fn>;
let errSpy: ReturnType<typeof vi.spyOn>;
let warnSpy: ReturnType<typeof vi.spyOn>;

function req(body: unknown, headers: Record<string, string> = {}, raw?: BodyInit | null, init: object = {}) {
  return new Request(URL_, {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/json", "x-real-ip": "10.0.0.1", ...headers },
    body: raw !== undefined ? raw : JSON.stringify(body),
    ...init,
  });
}
const ok = { message: "Kada će biti popravljena ulica?", name: "Amra" };

beforeEach(async () => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SLACK_WEBHOOK_URL", HOOK);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
  vi.stubEnv("TELEGRAM_CHAT_ID", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("ALLOWED_ORIGINS", "");
  slack = vi.fn(async () => new Response("ok", { status: 200 }));
  vi.stubGlobal("fetch", slack);
  errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  ({ POST } = (await import("@/app/api/chat/route")) as { POST: Handler });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  errSpy.mockRestore();
  warnSpy.mockRestore();
});

describe("POST /api/chat — accepted", () => {
  it("relays to Slack and answers 200 with a messageId", async () => {
    const res = await POST(req({ ...ok, contact: "061", neighbourhood: "Centar" }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.messageId).toMatch(/^msg_/);
    expect(slack).toHaveBeenCalledTimes(1);
    const [url, init] = slack.mock.calls[0];
    expect(url).toBe(HOOK);
    expect(init.method).toBe("POST");
    expect(JSON.stringify(JSON.parse(init.body))).toContain("Kada će biti popravljena ulica?");
    expect(init.body).toContain(json.messageId);
  });

  it("accepts the origin from ALLOWED_ORIGINS", async () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://preview.example/");
    expect((await POST(req(ok, { origin: "https://preview.example" }))).status).toBe(200);
  });

  it("accepts a streamed body without Content-Length", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify(ok));
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(bytes);
        c.close();
      },
    });
    const res = await POST(req(null, {}, stream as unknown as BodyInit, { duplex: "half" }));
    expect(res.status).toBe(200);
  });

  it("silently accepts a honeypot submission without relaying it", async () => {
    const res = await POST(req({ ...ok, website: "http://spam.example" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(slack).not.toHaveBeenCalled();
  });
});

describe("POST /api/chat — 403 origin", () => {
  it("rejects a missing Origin", async () => {
    const r = new Request(URL_, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(ok) });
    expect((await POST(r)).status).toBe(403);
    expect(slack).not.toHaveBeenCalled();
  });

  it("rejects a foreign Origin", async () => {
    expect((await POST(req(ok, { origin: "https://evil.example" }))).status).toBe(403);
    expect(slack).not.toHaveBeenCalled();
  });

  it("rejects the dev localhost origin in production", async () => {
    expect((await POST(req(ok, { origin: "http://localhost:3002" }))).status).toBe(403);
  });

  it("allows the dev localhost origin outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect((await POST(req(ok, { origin: "http://localhost:3002" }))).status).toBe(200);
  });
});

describe("POST /api/chat — 415 / 413 / 400", () => {
  it("415 for a non-JSON content type", async () => {
    const res = await POST(req(null, { "content-type": "text/plain" }, "hello"));
    expect(res.status).toBe(415);
    expect(slack).not.toHaveBeenCalled();
  });

  it("413 when Content-Length is over 16 KB", async () => {
    const res = await POST(req(ok, { "content-length": "16385" }));
    expect(res.status).toBe(413);
  });

  it("413 for a streamed body over 16 KB with no Content-Length", async () => {
    const chunk = new TextEncoder().encode('{"message":"' + "a".repeat(9000));
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(chunk);
        c.enqueue(chunk);
        c.close();
      },
    });
    const r = req(null, {}, stream as unknown as BodyInit, { duplex: "half" });
    expect(r.headers.get("content-length")).toBeNull();
    expect((await POST(r)).status).toBe(413);
    expect(slack).not.toHaveBeenCalled();
  });

  it("400 for malformed JSON", async () => {
    expect((await POST(req(null, {}, "{oops"))).status).toBe(400);
  });

  it("400 for a JSON array or scalar body", async () => {
    expect((await POST(req([1, 2]))).status).toBe(400);
    expect((await POST(req("text"))).status).toBe(400);
    expect((await POST(req(null, {}, "null"))).status).toBe(400);
  });

  it("400 for a message shorter than 5 characters", async () => {
    const res = await POST(req({ message: " abcd " }));
    expect(res.status).toBe(400);
    expect(slack).not.toHaveBeenCalled();
  });

  it("accepts exactly 5 and 3500 characters, rejects 3501", async () => {
    expect((await POST(req({ message: "abcde" }, { "x-real-ip": "10.0.1.1" }))).status).toBe(200);
    expect((await POST(req({ message: "a".repeat(3500) }, { "x-real-ip": "10.0.1.2" }))).status).toBe(200);
    expect((await POST(req({ message: "a".repeat(3501) }, { "x-real-ip": "10.0.1.3" }))).status).toBe(400);
  });

  it("sends Telegram text of at most 4096 visible characters at the limits", async () => {
    vi.stubEnv("SLACK_WEBHOOK_URL", "");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "tok");
    vi.stubEnv("TELEGRAM_CHAT_ID", "1");
    vi.resetModules();
    ({ POST } = (await import("@/app/api/chat/route")) as { POST: Handler });
    const res = await POST(
      req({
        message: "&".repeat(3500),
        name: "&".repeat(120),
        contact: "&".repeat(160),
        neighbourhood: "&".repeat(120),
      }, { "x-real-ip": "10.0.1.9" })
    );
    expect(res.status).toBe(200);
    const sent = JSON.parse((slack.mock.calls[0][1] as { body: string }).body).text as string;
    const vis = sent.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    expect(vis.length).toBeLessThanOrEqual(4096);
  });

  it("400 when the message is missing or not a string", async () => {
    expect((await POST(req({}))).status).toBe(400);
    expect((await POST(req({ message: 12345678 }))).status).toBe(400);
  });
});

describe("POST /api/chat — 429 rate limit", () => {
  it("answers 429 with Retry-After on the 6th request in a minute", async () => {
    for (let i = 0; i < 5; i++) expect((await POST(req(ok, { "x-real-ip": "10.9.9.9" }))).status).toBe(200);
    const res = await POST(req(ok, { "x-real-ip": "10.9.9.9" }));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(typeof (await res.json()).error).toBe("string");
    expect(slack).toHaveBeenCalledTimes(5);
  });

  it("limits per client IP, not globally", async () => {
    for (let i = 0; i < 5; i++) await POST(req(ok, { "x-real-ip": "10.9.9.9" }));
    expect((await POST(req(ok, { "x-real-ip": "10.9.9.10" }))).status).toBe(200);
  });

  it("cannot be dodged by rotating X-Forwarded-For", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await POST(req(ok, { "x-real-ip": "10.8.8.8", "x-forwarded-for": `7.7.7.${i}` }))).status).toBe(200);
    }
    expect((await POST(req(ok, { "x-real-ip": "10.8.8.8", "x-forwarded-for": "7.7.7.99" }))).status).toBe(429);
  });

  it("does not spend a slot on an invalid message", async () => {
    for (let i = 0; i < 10; i++) expect((await POST(req({ message: "x" }, { "x-real-ip": "10.7.7.7" }))).status).toBe(400);
    expect((await POST(req(ok, { "x-real-ip": "10.7.7.7" }))).status).toBe(200);
  });
});

describe("POST /api/chat — delivery failures", () => {
  it("502 when Slack answers non-2xx", async () => {
    slack.mockResolvedValueOnce(new Response("bad", { status: 500 }));
    expect((await POST(req(ok))).status).toBe(502);
  });

  it("502 when the Slack request throws", async () => {
    slack.mockRejectedValueOnce(new Error("ECONNRESET"));
    expect((await POST(req(ok))).status).toBe(502);
  });

  it("503 in production with no channel configured", async () => {
    vi.stubEnv("SLACK_WEBHOOK_URL", "");
    const res = await POST(req(ok));
    expect(res.status).toBe(503);
    expect(slack).not.toHaveBeenCalled();
  });

  it("relays to Telegram when only Telegram is configured", async () => {
    vi.stubEnv("SLACK_WEBHOOK_URL", "");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
    vi.stubEnv("TELEGRAM_CHAT_ID", "42");
    const res = await POST(req(ok));
    expect(res.status).toBe(200);
    expect(slack.mock.calls[0][0]).toBe("https://api.telegram.org/bot123:abc/sendMessage");
  });
});

describe("POST /api/chat — logging", () => {
  const allStrings = (spy: ReturnType<typeof vi.spyOn>) => {
    expect(spy).toHaveBeenCalled();
    for (const call of spy.mock.calls) for (const arg of call) expect(typeof arg).toBe("string");
  };

  it("logs only message strings when Slack throws", async () => {
    slack.mockRejectedValueOnce(new Error("ECONNRESET to hook"));
    await POST(req(ok));
    allStrings(errSpy);
    const text = errSpy.mock.calls.flat().join(" ");
    expect(text).toContain("ECONNRESET to hook");
    expect(text).not.toContain("    at ");
  });

  it("logs only an HTTP status string when Slack answers an error", async () => {
    slack.mockResolvedValueOnce(new Response("bad", { status: 500 }));
    await POST(req(ok));
    allStrings(errSpy);
    expect(errSpy.mock.calls.flat().join(" ")).toContain("HTTP 500");
  });

  it("logs only strings when the rate-limit store fails", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://eu1-test.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "tok_secret");
    vi.resetModules();
    ({ POST } = (await import("@/app/api/chat/route")) as { POST: Handler });
    slack.mockImplementation(async (url: string) =>
      String(url).includes("upstash") ? new Response("down", { status: 503 }) : new Response("ok", { status: 200 }),
    );
    expect((await POST(req(ok))).status).toBe(200);
    allStrings(errSpy);
    expect(errSpy.mock.calls.flat().join(" ")).not.toContain("tok_secret");
  });

  it("never logs the webhook URL or the citizen's message", async () => {
    slack.mockRejectedValueOnce(new Error("boom"));
    await POST(req({ message: "tajna poruka građanina" }));
    const text = [...errSpy.mock.calls, ...warnSpy.mock.calls].flat().join(" ");
    expect(text).not.toContain(HOOK);
    expect(text).not.toContain("tajna poruka");
  });
});
