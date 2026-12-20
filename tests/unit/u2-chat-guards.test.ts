import { describe, expect, it } from "vitest";
import { clientIp, isAllowedOrigin, readCappedJson } from "@/lib/chat/guards";

const h = (init: Record<string, string>) => new Headers(init);

describe("clientIp", () => {
  it("prefers x-real-ip over x-vercel-forwarded-for", () => {
    expect(clientIp(h({ "x-real-ip": "1.1.1.1", "x-vercel-forwarded-for": "2.2.2.2" }))).toBe("1.1.1.1");
  });

  it("trims x-real-ip", () => {
    expect(clientIp(h({ "x-real-ip": "  1.1.1.1  " }))).toBe("1.1.1.1");
  });

  it("falls back to the first x-vercel-forwarded-for entry", () => {
    expect(clientIp(h({ "x-vercel-forwarded-for": " 2.2.2.2 , 3.3.3.3" }))).toBe("2.2.2.2");
  });

  it("falls back to 'unknown' when no platform header is present", () => {
    expect(clientIp(h({}))).toBe("unknown");
  });

  it("never reads x-forwarded-for, alone or alongside platform headers", () => {
    expect(clientIp(h({ "x-forwarded-for": "9.9.9.9" }))).toBe("unknown");
    expect(clientIp(h({ "x-forwarded-for": "9.9.9.9", "x-real-ip": "1.1.1.1" }))).toBe("1.1.1.1");
    expect(clientIp(h({ "x-forwarded-for": "9.9.9.9", "x-vercel-forwarded-for": "2.2.2.2" }))).toBe("2.2.2.2");
  });

  it("ignores a blank x-real-ip and uses the next source", () => {
    expect(clientIp(h({ "x-real-ip": "   ", "x-vercel-forwarded-for": "2.2.2.2" }))).toBe("2.2.2.2");
  });
});

describe("isAllowedOrigin", () => {
  const prod = { NODE_ENV: "production" };

  it("allows the built-in production origins", () => {
    expect(isAllowedOrigin("https://kerimsmailbegovic.ba", prod)).toBe(true);
    expect(isAllowedOrigin("https://www.kerimsmailbegovic.ba", prod)).toBe(true);
  });

  it("rejects a missing or empty origin", () => {
    expect(isAllowedOrigin(null, prod)).toBe(false);
    expect(isAllowedOrigin("", prod)).toBe(false);
  });

  it("rejects look-alike and foreign origins", () => {
    for (const o of [
      "https://evil.example",
      "https://kerimsmailbegovic.ba.evil.example",
      "http://kerimsmailbegovic.ba",
      "https://kerimsmailbegovic.ba:8443",
      "null",
    ]) {
      expect(isAllowedOrigin(o, prod), o).toBe(false);
    }
  });

  it("adds origins from ALLOWED_ORIGINS, trimming spaces and trailing slashes", () => {
    const env = { NODE_ENV: "production", ALLOWED_ORIGINS: " https://preview.example/ , https://b.example,, " };
    expect(isAllowedOrigin("https://preview.example", env)).toBe(true);
    expect(isAllowedOrigin("https://b.example", env)).toBe(true);
    expect(isAllowedOrigin("https://c.example", env)).toBe(false);
  });

  it("allows the live vercel.app address without any env", () => {
    expect(isAllowedOrigin("https://kerimsmailbegovic.vercel.app", prod)).toBe(true);
    expect(isAllowedOrigin("http://kerimsmailbegovic.vercel.app", prod)).toBe(false);
    expect(isAllowedOrigin("https://kerimsmailbegovic.vercel.app.evil.example", prod)).toBe(false);
  });

  it("allows the deployment's own Vercel URLs (bare host or with scheme), nothing else", () => {
    const env = {
      NODE_ENV: "production",
      VERCEL_URL: "kerimsmailbegovic-abc123-ad-ss.vercel.app",
      VERCEL_BRANCH_URL: "https://kerimsmailbegovic-git-novosti-ad-ss.vercel.app/",
    };
    expect(isAllowedOrigin("https://kerimsmailbegovic-abc123-ad-ss.vercel.app", env)).toBe(true);
    expect(isAllowedOrigin("https://kerimsmailbegovic-git-novosti-ad-ss.vercel.app", env)).toBe(true);
    expect(isAllowedOrigin("https://kerimsmailbegovic-other-ad-ss.vercel.app", env)).toBe(false);
    expect(isAllowedOrigin("https://kerimsmailbegovic-abc123-ad-ss.vercel.app", prod)).toBe(false);
  });

  it("ignores blank Vercel URL variables", () => {
    const env = { NODE_ENV: "production", VERCEL_URL: "  ", VERCEL_BRANCH_URL: "" };
    expect(isAllowedOrigin("https://", env)).toBe(false);
  });

  it("allows http://localhost:3002 outside production only", () => {
    expect(isAllowedOrigin("http://localhost:3002", { NODE_ENV: "development" })).toBe(true);
    expect(isAllowedOrigin("http://localhost:3002", { NODE_ENV: "test" })).toBe(true);
    expect(isAllowedOrigin("http://localhost:3002", {})).toBe(true);
    expect(isAllowedOrigin("http://localhost:3002", prod)).toBe(false);
  });

  it("does not allow other localhost ports", () => {
    expect(isAllowedOrigin("http://localhost:3000", { NODE_ENV: "development" })).toBe(false);
  });
});

describe("readCappedJson", () => {
  const MAX = 100;
  const post = (body: BodyInit | null, headers: Record<string, string> = { "content-type": "application/json" }, init: object = {}) =>
    new Request("http://x.test/api/chat", { method: "POST", headers, body, ...init });

  const streamOf = (...chunks: Uint8Array[]) =>
    new ReadableStream<Uint8Array>({
      start(c) {
        for (const ch of chunks) c.enqueue(ch);
        c.close();
      },
    });
  const streamReq = (stream: ReadableStream<Uint8Array>, headers: Record<string, string> = { "content-type": "application/json" }) =>
    post(stream as unknown as BodyInit, headers, { duplex: "half" });

  it("parses a JSON object body", async () => {
    expect(await readCappedJson(post('{"a":1}'), MAX)).toEqual({ ok: true, value: { a: 1 } });
  });

  it("accepts content-type with parameters and upper case", async () => {
    const r = await readCappedJson(post('{"a":1}', { "content-type": "Application/JSON; charset=utf-8" }), MAX);
    expect(r).toEqual({ ok: true, value: { a: 1 } });
  });

  it("returns 415 for a missing or non-JSON content-type", async () => {
    expect(await readCappedJson(post("{}", {}), MAX)).toEqual({ ok: false, status: 415 });
    expect(await readCappedJson(post("{}", { "content-type": "text/plain" }), MAX)).toEqual({ ok: false, status: 415 });
    expect(await readCappedJson(post("a=1", { "content-type": "application/x-www-form-urlencoded" }), MAX)).toEqual({ ok: false, status: 415 });
  });

  it("returns 413 from the Content-Length header without reading the body", async () => {
    const req = post("{}", { "content-type": "application/json", "content-length": String(MAX + 1) });
    expect(await readCappedJson(req, MAX)).toEqual({ ok: false, status: 413 });
    expect(req.bodyUsed).toBe(false);
  });

  it("accepts a body exactly at the cap", async () => {
    const body = JSON.stringify({ s: "x".repeat(MAX - 8) });
    expect(new TextEncoder().encode(body).length).toBe(MAX);
    expect((await readCappedJson(post(body), MAX)).ok).toBe(true);
  });

  it("returns 413 for a streamed body over the cap with no Content-Length", async () => {
    const enc = new TextEncoder();
    const req = streamReq(streamOf(enc.encode('{"s":"'), enc.encode("x".repeat(MAX)), enc.encode('"}')));
    expect(req.headers.get("content-length")).toBeNull();
    expect(await readCappedJson(req, MAX)).toEqual({ ok: false, status: 413 });
  });

  it("stops pulling the stream once the cap is crossed", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled += 1;
        c.enqueue(new Uint8Array(60));
      },
    });
    expect(await readCappedJson(streamReq(stream), MAX)).toEqual({ ok: false, status: 413 });
    expect(pulled).toBeLessThan(10);
  });

  it("returns 413 when the real body exceeds the cap despite a small declared length", async () => {
    const body = "x".repeat(MAX + 50);
    const req = post(`{"s":"${body}"}`, { "content-type": "application/json", "content-length": "10" });
    expect(await readCappedJson(req, MAX)).toEqual({ ok: false, status: 413 });
  });

  it("counts bytes, not characters", async () => {
    const body = JSON.stringify({ s: "č".repeat(40) }); // 48 chars, 88 bytes
    expect(body.length).toBeLessThan(80);
    expect(new TextEncoder().encode(body).length).toBe(88);
    expect((await readCappedJson(post(body), 80)).ok).toBe(false);
    expect((await readCappedJson(post(body), 88)).ok).toBe(true);
  });

  it("returns 400 for malformed JSON and for an empty body", async () => {
    expect(await readCappedJson(post("{not json"), MAX)).toEqual({ ok: false, status: 400 });
    expect(await readCappedJson(post(""), MAX)).toEqual({ ok: false, status: 400 });
    expect(await readCappedJson(post(null), MAX)).toEqual({ ok: false, status: 400 });
  });

  it("returns valid non-object JSON as a value for the caller to judge", async () => {
    expect(await readCappedJson(post("[1,2]"), MAX)).toEqual({ ok: true, value: [1, 2] });
  });
});
