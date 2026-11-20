import { test, expect, type APIRequestContext } from "@playwright/test";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { startNext, evidence, shot, mark, type NextServer } from "./_helpers";
import { startStubs, type Stubs } from "./w2/stubs";
import { rawPost, VALID } from "./w2/http";

/* W2 — chat API guards + shared rate limit (REQS.md, "W2 Chat API guards + shared rate limit"). */

const PORT = 3202;
const MEM_PORT = 3232;
const BASE = `http://127.0.0.1:${PORT}`;
const ORIGIN = BASE;

let stubs: Stubs;
let srv: NextServer;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  stubs = await startStubs();
  srv = await startNext(PORT, {
    SLACK_WEBHOOK_URL: stubs.slackUrl,
    UPSTASH_REDIS_REST_URL: stubs.upstashUrl,
    UPSTASH_REDIS_REST_TOKEN: "test",
    ALLOWED_ORIGINS: ORIGIN,
  });
});

test.afterAll(async () => {
  await srv?.stop();
  await stubs?.stop();
});

test.beforeEach(async () => {
  await stubs.reset();
});

let ipSeq = 0;
/** A client address no other test uses, so counters never leak between tests. */
const freshIp = () => `10.2.${Math.floor(++ipSeq / 250)}.${(ipSeq % 250) + 1}`;

type Sent = { status: number; json: any; text: string };

async function post(
  request: APIRequestContext,
  opts: { ip?: string; origin?: string | null; contentType?: string; headers?: Record<string, string>; body?: unknown; base?: string } = {},
): Promise<Sent> {
  const headers: Record<string, string> = { "content-type": opts.contentType ?? "application/json", ...(opts.headers ?? {}) };
  const origin = opts.origin === undefined ? ORIGIN : opts.origin;
  if (origin !== null) headers["origin"] = origin;
  if (opts.ip) headers["x-real-ip"] = opts.ip;
  const data = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body ?? VALID);
  const res = await request.post(`${opts.base ?? BASE}/api/chat`, { headers, data });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status(), json, text };
}

const bytes = (o: unknown) => Buffer.byteLength(typeof o === "string" ? o : JSON.stringify(o));
const msgOf = (log: any[]) => log.map((e) => JSON.stringify(e)).join("\n");

function listMessages(): Record<string, number> {
  const dir = path.join(process.cwd(), ".messages");
  const out: Record<string, number> = {};
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) out[f] = statSync(path.join(dir, f)).size;
  return out;
}

/* ------------------------------------------------------------------ W2.01 */

test("W2.01 accepts a valid request and relays it", async ({ page, request }, testInfo) => {
  const body = { ...VALID, message: "W2.01 relay check via API" };
  const r = await post(request, { ip: freshIp(), body });
  const log = await stubs.slackLog();
  expect(r.status).toBe(200);
  expect(r.json?.ok).toBe(true);
  expect(log).toHaveLength(1);
  expect(msgOf(log)).toContain(body.message);

  // The same thing through the real widget, so the browser's own headers are proven acceptable.
  await stubs.reset();
  await page.goto(`${BASE}/?intro=0`); // ?intro=0 skips the opening animation
  await page.getByRole("button", { name: "Pitajte Kerima" }).click();
  await page.locator("#cw-q").fill("W2.01 poruka poslana kroz widget");
  await page.getByRole("button", { name: "Nastavite" }).click();
  await page.locator("#cw-name").fill("Test Građanin");
  await page.locator("#cw-contact").fill("test@example.com");
  await page.getByRole("button", { name: "Pošalji" }).click();
  await expect(page.getByText("Poslano", { exact: true })).toBeVisible();
  await mark(page, "#chat-panel", "W2.01 widget: 200, message relayed", true);
  await shot(page, testInfo, "widget");
  const widgetLog = await stubs.slackLog();
  expect(widgetLog).toHaveLength(1);
  expect(msgOf(widgetLog)).toContain("W2.01 poruka poslana kroz widget");

  await evidence(page, {
    id: "W2.01", title: "accepts a valid request and relays it", ok: true,
    rows: [
      ["request", `POST /api/chat  Content-Type: application/json  Origin: ${ORIGIN}  x-real-ip: (fresh)  body ${bytes(body)} bytes`],
      ["response", `${r.status} ${r.text}`],
      ["slack stub (API call)", "1 entry containing: " + body.message],
      ["widget path", `UI send -> "Poslano" shown; slack stub 1 entry containing the widget text`],
    ],
  });
  await shot(page, testInfo);
});

/* ------------------------------------------------------------------ W2.02 */

test("W2.02 rejects non-JSON content type", async ({ page, request }, testInfo) => {
  const r = await post(request, { ip: freshIp(), contentType: "text/plain", body: JSON.stringify(VALID) });
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.02", title: "rejects non-JSON content type", ok: r.status === 415 && log.length === 0,
    rows: [
      ["request", `POST /api/chat  Content-Type: text/plain  Origin: ${ORIGIN}  body ${bytes(VALID)} bytes (valid JSON text)`],
      ["response", `${r.status} ${r.text}`],
      ["slack stub entries", String(log.length)],
    ],
  });
  await shot(page, testInfo);
  expect(r.status).toBe(415);
  expect(log).toHaveLength(0);
});

/* ------------------------------------------------------------------ W2.03 */

test("W2.03 rejects a foreign origin", async ({ page, request }, testInfo) => {
  const evil = await post(request, { ip: freshIp(), origin: "https://evil.example" });
  const dev = await post(request, { ip: freshIp(), origin: "http://localhost:3002" }); // dev-only origin, closed in production
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.03", title: "rejects a foreign origin", ok: evil.status === 403 && dev.status === 403 && log.length === 0,
    rows: [
      ["request 1", `POST /api/chat  Content-Type: application/json  Origin: https://evil.example  body ${bytes(VALID)} bytes`],
      ["response 1", `${evil.status} ${evil.text}`],
      ["request 2", "same, Origin: http://localhost:3002 (production build)"],
      ["response 2", `${dev.status} ${dev.text}`],
      ["slack stub entries", String(log.length)],
    ],
  });
  await shot(page, testInfo);
  expect(evil.status).toBe(403);
  expect(dev.status).toBe(403);
  expect(log).toHaveLength(0);
});

/* ------------------------------------------------------------------ W2.04 */

test("W2.04 rejects a missing origin", async ({ page, request }, testInfo) => {
  const r = await post(request, { ip: freshIp(), origin: null });
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.04", title: "rejects a missing origin", ok: r.status === 403 && log.length === 0,
    rows: [
      ["request", `POST /api/chat  Content-Type: application/json  (no Origin header)  body ${bytes(VALID)} bytes`],
      ["response", `${r.status} ${r.text}`],
      ["slack stub entries", String(log.length)],
    ],
  });
  await shot(page, testInfo);
  expect(r.status).toBe(403);
  expect(log).toHaveLength(0);
});

/* ------------------------------------------------------------------ W2.05 */

test("W2.05 accepts origins from ALLOWED_ORIGINS", async ({ page, request }, testInfo) => {
  const listed = await post(request, { ip: freshIp(), origin: ORIGIN });
  const builtin = await post(request, { ip: freshIp(), origin: "https://kerimsmailbegovic.ba" });
  const unlisted = await post(request, { ip: freshIp(), origin: "http://127.0.0.1:3299" });
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.05", title: "accepts origins from ALLOWED_ORIGINS", ok: listed.status === 200 && builtin.status === 200 && unlisted.status === 403,
    rows: [
      ["env", `ALLOWED_ORIGINS=${ORIGIN}`],
      ["request 1", `Origin: ${ORIGIN} (listed in env)  -> ${listed.status}`],
      ["request 2", `Origin: https://kerimsmailbegovic.ba (built in)  -> ${builtin.status}`],
      ["request 3", `Origin: http://127.0.0.1:3299 (not listed)  -> ${unlisted.status}`],
      ["slack stub entries", `${log.length} (expected 2)`],
    ],
  });
  await shot(page, testInfo);
  expect(listed.status).toBe(200);
  expect(builtin.status).toBe(200);
  expect(unlisted.status).toBe(403);
  expect(log).toHaveLength(2);
});

/* ------------------------------------------------------------------ W2.06 */

test("W2.06 rejects a body over 16 KB by header", async ({ page }, testInfo) => {
  const payload = Buffer.from(JSON.stringify({ ...VALID, message: "x".repeat(19_900) }));
  const r = await rawPost(PORT, "/api/chat", {
    headers: { "content-type": "application/json", origin: ORIGIN, "x-real-ip": freshIp(), "content-length": String(payload.length) },
    chunks: [payload],
  });
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.06", title: "rejects a body over 16 KB by header", ok: r.status === 413 && log.length === 0,
    rows: [
      ["request", `POST /api/chat  Content-Type: application/json  Content-Length: ${payload.length}  Origin: ${ORIGIN}`],
      ["response", `${r.status} ${r.body}`],
      ["slack stub entries", String(log.length)],
    ],
  });
  await shot(page, testInfo);
  expect(r.status).toBe(413);
  expect(log).toHaveLength(0);
});

/* ------------------------------------------------------------------ W2.07 */

test("W2.07 rejects a body over 16 KB without a length header", async ({ page }, testInfo) => {
  // Valid JSON, 20 KB, sent chunked: if the parser ever saw it, it would parse and be relayed.
  const payload = Buffer.from(JSON.stringify({ ...VALID, message: "y".repeat(19_900) }));
  const half = Math.floor(payload.length / 2);
  const r = await rawPost(PORT, "/api/chat", {
    headers: { "content-type": "application/json", origin: ORIGIN, "x-real-ip": freshIp(), "transfer-encoding": "chunked" },
    chunks: [payload.subarray(0, half), payload.subarray(half)],
    chunked: true,
  });
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.07", title: "rejects a body over 16 KB without a length header", ok: r.status === 413 && log.length === 0,
    rows: [
      ["request", `POST /api/chat  Transfer-Encoding: chunked (no Content-Length)  2 chunks, ${payload.length} bytes total (valid JSON)`],
      ["response", `${r.status} ${r.body}`],
      ["slack stub entries", `${log.length} (a parsed body would have been relayed)`],
    ],
  });
  await shot(page, testInfo);
  expect(r.status).toBe(413);
  expect(log).toHaveLength(0);
});

/* ------------------------------------------------------------------ W2.08 */

test("W2.08 keeps the 5–4000 character rule", async ({ page, request }, testInfo) => {
  const short = await post(request, { ip: freshIp(), body: { ...VALID, message: "abcd" } });
  const long = await post(request, { ip: freshIp(), body: { ...VALID, message: "a".repeat(4001) } });
  const edge = await post(request, { ip: freshIp(), body: { ...VALID, message: "a".repeat(5) } });
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.08", title: "keeps the 5–4000 character rule", ok: short.status === 400 && long.status === 400,
    rows: [
      ["request 1", "message of 4 characters"],
      ["response 1", `${short.status} ${short.text}`],
      ["request 2", `message of 4001 characters (body ${bytes({ ...VALID, message: "a".repeat(4001) })} bytes, under the 16 KB cap)`],
      ["response 2", `${long.status} ${long.text}`],
      ["request 3 (edge)", `message of 5 characters -> ${edge.status}`],
      ["slack stub entries", `${log.length} (only the edge case)`],
    ],
  });
  await shot(page, testInfo);
  expect(short.status).toBe(400);
  expect(long.status).toBe(400);
  expect(edge.status).toBe(200);
  expect(log).toHaveLength(1);
});

/* ------------------------------------------------------------------ W2.09 */

test("W2.09 limits 5 per minute per client", async ({ page, request }, testInfo) => {
  const ip = freshIp();
  const codes: number[] = [];
  let last: Sent | undefined;
  for (let i = 0; i < 6; i++) { last = await post(request, { ip }); codes.push(last.status); }
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.09", title: "limits 5 per minute per client", ok: codes.join() === "200,200,200,200,200,429",
    rows: [
      ["request", `6 x POST /api/chat  Origin: ${ORIGIN}  x-real-ip: ${ip}  body ${bytes(VALID)} bytes`],
      ["statuses", codes.join(", ")],
      ["6th body", last!.text],
      ["slack stub entries", `${log.length} (expected 5)`],
    ],
  });
  await shot(page, testInfo);
  expect(codes).toEqual([200, 200, 200, 200, 200, 429]);
  expect(log).toHaveLength(5);
});

/* ------------------------------------------------------------------ W2.10 */

test("W2.10 ignores a spoofed X-Forwarded-For", async ({ page, request }, testInfo) => {
  const ip = freshIp();
  const codes: number[] = [];
  const xffs: string[] = [];
  for (let i = 0; i < 6; i++) {
    const xff = `203.0.113.${(i * 37 + 11) % 250}, 198.51.100.${(i * 53 + 7) % 250}`;
    xffs.push(xff);
    codes.push((await post(request, { ip, headers: { "x-forwarded-for": xff } })).status);
  }
  await evidence(page, {
    id: "W2.10", title: "ignores a spoofed X-Forwarded-For", ok: codes[5] === 429 && codes.slice(0, 5).every((c) => c === 200),
    rows: [
      ["request", `6 x POST /api/chat  x-real-ip: ${ip}  X-Forwarded-For: a different random value each time`],
      ["X-Forwarded-For sent", xffs.join("  |  ")],
      ["statuses", codes.join(", ")],
    ],
  });
  await shot(page, testInfo);
  expect(codes).toEqual([200, 200, 200, 200, 200, 429]);
});

/* ------------------------------------------------------------------ W2.11 */

test("W2.11 limits 10 per day per client", async ({ page, request }, testInfo) => {
  const ip = freshIp();
  const codes: number[] = [];
  for (let i = 0; i < 5; i++) codes.push((await post(request, { ip })).status);
  const expired1 = await stubs.expire("rl:min"); // the minute window ends; the daily key lives on
  for (let i = 0; i < 5; i++) codes.push((await post(request, { ip })).status);
  const expired2 = await stubs.expire("rl:min");
  const eleventh = await post(request, { ip });
  const keys = await stubs.upstashKeys();
  const log = await stubs.slackLog();
  await evidence(page, {
    id: "W2.11", title: "limits 10 per day per client", ok: codes.every((c) => c === 200) && eleventh.status === 429,
    rows: [
      ["request", `11 x POST /api/chat  x-real-ip: ${ip}; minute keys expired in the Upstash stub after the 5th and 10th`],
      ["statuses 1-10", codes.join(", ")],
      ["stub expiry", `/_expire?prefix=rl:min -> ${expired1} then ${expired2} keys dropped`],
      ["11th", `${eleventh.status} ${eleventh.text}`],
      ["upstash keys", JSON.stringify(keys)],
      ["slack stub entries", `${log.length} (expected 10)`],
    ],
  });
  await shot(page, testInfo);
  expect(codes.every((c) => c === 200)).toBe(true);
  expect(eleventh.status).toBe(429);
  expect(log).toHaveLength(10);
});

/* ------------------------------------------------------------------ W2.12 */

test("W2.12 stores counters in Upstash when configured", async ({ page, request }, testInfo) => {
  const ip = freshIp();
  const r = await post(request, { ip });
  const keys = await stubs.upstashKeys();
  const mine = Object.entries(keys).filter(([k]) => k.includes(ip));
  await evidence(page, {
    id: "W2.12", title: "stores counters in Upstash when configured", ok: r.status === 200 && mine.length > 0 && mine.some(([, v]) => v.value === 1),
    rows: [
      ["request", `1 x POST /api/chat  x-real-ip: ${ip}  (UPSTASH_REDIS_REST_URL -> stub :3222)`],
      ["response", `${r.status} ${r.text}`],
      ["upstash stub keys", JSON.stringify(keys, null, 1)],
    ],
  });
  await shot(page, testInfo);
  expect(r.status).toBe(200);
  expect(mine.length).toBeGreaterThan(0);
  expect(mine.some(([, v]) => v.value === 1)).toBe(true);
});

/* ------------------------------------------------------------------ W2.13 */

test("W2.13 falls back to memory without Upstash", async ({ page, request }, testInfo) => {
  const mem = await startNext(MEM_PORT, {
    SLACK_WEBHOOK_URL: stubs.slackUrl,
    ALLOWED_ORIGINS: `http://127.0.0.1:${MEM_PORT}`,
    UPSTASH_REDIS_REST_URL: undefined,
    UPSTASH_REDIS_REST_TOKEN: undefined,
  });
  try {
    const ip = freshIp();
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await post(request, { ip, base: `http://127.0.0.1:${MEM_PORT}`, origin: `http://127.0.0.1:${MEM_PORT}` })).status);
    const keys = await stubs.upstashKeys();
    await evidence(page, {
      id: "W2.13", title: "falls back to memory without Upstash", ok: codes.join() === "200,200,200,200,200,429",
      rows: [
        ["server", `second instance on :${MEM_PORT}, no UPSTASH_* in its environment`],
        ["request", `6 x POST /api/chat  x-real-ip: ${ip}`],
        ["statuses", codes.join(", ")],
        ["upstash stub keys", `${Object.keys(keys).length} (untouched)`],
      ],
    });
    await shot(page, testInfo);
    expect(codes).toEqual([200, 200, 200, 200, 200, 429]);
    expect(Object.keys(keys)).toHaveLength(0);
  } finally {
    await mem.stop();
  }
});

/* ------------------------------------------------------------------ W2.14 */

test("W2.14 logs only the error message", async ({ page, request }, testInfo) => {
  async function failureLines(mode: "500" | "drop") {
    await stubs.setSlackMode(mode);
    const from = srv.logs().length;
    const r = await post(request, { ip: freshIp() });
    for (let i = 0; i < 20 && !/Slack delivery failed/.test(srv.logs().slice(from)); i++) await new Promise((res) => setTimeout(res, 100));
    return { r, text: srv.logs().slice(from) };
  }
  const http500 = await failureLines("500");
  const dropped = await failureLines("drop");
  const stackLine = /^\s+at\s/m;
  const objectDump = /\[object|\{\s*\[cause\]|\bcause:/;
  const failLine = (t: string) => t.split("\n").find((l) => /Slack delivery failed/.test(l)) ?? "(no line)";
  const ok =
    http500.r.status === 502 && dropped.r.status === 502 &&
    /Slack delivery failed/.test(http500.text) && /Slack delivery failed.*fetch failed/.test(dropped.text) &&
    ![http500.text, dropped.text].some((t) => stackLine.test(t) || objectDump.test(t));
  await evidence(page, {
    id: "W2.14", title: "logs only the error message", ok,
    rows: [
      ["slack stub mode 500", `relay answered ${http500.r.status}`],
      ["stderr line (500)", failLine(http500.text)],
      ["slack stub mode drop (socket destroyed)", `relay answered ${dropped.r.status}`],
      ["stderr line (drop)", failLine(dropped.text)],
      ["stack lines / object dumps in the new output", `${[http500.text, dropped.text].some((t) => stackLine.test(t))} / ${[http500.text, dropped.text].some((t) => objectDump.test(t))}`],
    ],
  });
  await shot(page, testInfo);
  expect(http500.r.status).toBe(502);
  expect(dropped.r.status).toBe(502);
  expect(http500.text).toMatch(/Slack delivery failed/);
  expect(dropped.text).toMatch(/Slack delivery failed.*fetch failed/);
  for (const t of [http500.text, dropped.text]) {
    expect(t).not.toMatch(stackLine);
    expect(t).not.toMatch(objectDump);
  }
});

/* ------------------------------------------------------------------ W2.15 */

test("W2.15 writes no message log in production", async ({ page, request }, testInfo) => {
  const before = listMessages();
  const r1 = await post(request, { ip: freshIp(), body: { ...VALID, message: "W2.15 production log check" } });
  const r2 = await post(request, { ip: freshIp(), body: { ...VALID, message: "W2.15 second production check" } });
  const after = listMessages();
  await evidence(page, {
    id: "W2.15", title: "writes no message log in production", ok: r1.status === 200 && r2.status === 200 && JSON.stringify(before) === JSON.stringify(after),
    rows: [
      ["server", "next start, NODE_ENV=production"],
      ["requests", `2 x valid POST /api/chat -> ${r1.status}, ${r2.status}`],
      [".messages before", JSON.stringify(before)],
      [".messages after", JSON.stringify(after)],
    ],
  });
  await shot(page, testInfo);
  expect(r1.status).toBe(200);
  expect(r2.status).toBe(200);
  expect(after).toEqual(before);
});
