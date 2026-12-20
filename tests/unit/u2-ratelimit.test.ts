import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "@/lib/ratelimit";

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

let t = 0;
const now = () => t;
const noFetch = vi.fn(async () => {
  throw new Error("fetch must not be called without Upstash env");
});

beforeEach(() => {
  t = 1_700_000_000_000;
  noFetch.mockClear();
});

describe("memory limiter", () => {
  const make = () => createRateLimiter({ now, fetch: noFetch as unknown as typeof fetch, env: {} });

  it("allows 5 per minute and denies the 6th with a retryAfter", async () => {
    const rl = make();
    for (let i = 0; i < 5; i++) expect((await rl.check("1.1.1.1")).allowed).toBe(true);
    const v = await rl.check("1.1.1.1");
    expect(v.allowed).toBe(false);
    expect(v.retryAfter).toBeGreaterThan(0);
    expect(v.retryAfter).toBeLessThanOrEqual(60);
    expect(noFetch).not.toHaveBeenCalled();
  });

  it("tracks clients independently", async () => {
    const rl = make();
    for (let i = 0; i < 5; i++) await rl.check("1.1.1.1");
    expect((await rl.check("1.1.1.1")).allowed).toBe(false);
    expect((await rl.check("2.2.2.2")).allowed).toBe(true);
  });

  it("keeps denying inside the minute and allows again once the window has passed", async () => {
    const rl = make();
    for (let i = 0; i < 5; i++) await rl.check("ip");
    t += 59_000;
    expect((await rl.check("ip")).allowed).toBe(false);
    t += 2_000;
    expect((await rl.check("ip")).allowed).toBe(true);
  });

  it("does not spend a slot on a denied request", async () => {
    const rl = make();
    for (let i = 0; i < 5; i++) await rl.check("ip");
    for (let i = 0; i < 20; i++) expect((await rl.check("ip")).allowed).toBe(false);
    t += MIN + 1;
    // only the 5 real hits count towards the day: 5 more are still allowed
    for (let i = 0; i < 5; i++) expect((await rl.check("ip")).allowed).toBe(true);
    t += MIN + 1;
    expect((await rl.check("ip")).allowed).toBe(false); // 10 per day reached
  });

  it("allows 10 per 24 hours and denies the 11th with a longer retryAfter", async () => {
    const rl = make();
    for (let burst = 0; burst < 2; burst++) {
      for (let i = 0; i < 5; i++) expect((await rl.check("ip")).allowed).toBe(true);
      t += MIN + 1;
    }
    const v = await rl.check("ip");
    expect(v.allowed).toBe(false);
    expect(v.retryAfter).toBeGreaterThan(60);
    expect(v.retryAfter).toBeLessThanOrEqual(DAY / 1000);
  });

  it("resets the daily allowance after 24 hours", async () => {
    const rl = make();
    for (let burst = 0; burst < 2; burst++) {
      for (let i = 0; i < 5; i++) await rl.check("ip");
      t += MIN + 1;
    }
    expect((await rl.check("ip")).allowed).toBe(false);
    t += DAY;
    expect((await rl.check("ip")).allowed).toBe(true);
  });

  it("gives separate limiters separate state", async () => {
    const a = make();
    const b = make();
    for (let i = 0; i < 5; i++) await a.check("ip");
    expect((await a.check("ip")).allowed).toBe(false);
    expect((await b.check("ip")).allowed).toBe(true);
  });
});

/* A tiny in-memory Redis that speaks the Upstash REST pipeline format. */
function fakeUpstash() {
  const store = new Map<string, { n: number; exp: number | null }>();
  const calls: { url: string; init: RequestInit; cmds: (string | number)[][] }[] = [];
  const fetchFn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const cmds = JSON.parse(String(init?.body)) as (string | number)[][];
    calls.push({ url: String(url), init: init ?? {}, cmds });
    const results = cmds.map(([op, key, arg]) => {
      const k = String(key);
      const e = store.get(k);
      if (e && e.exp !== null && e.exp <= t) store.delete(k);
      if (op === "INCR") {
        const cur = store.get(k) ?? { n: 0, exp: null };
        cur.n += 1;
        store.set(k, cur);
        return cur.n;
      }
      if (op === "TTL") {
        const cur = store.get(k);
        if (!cur) return -2;
        return cur.exp === null ? -1 : Math.ceil((cur.exp - t) / 1000);
      }
      if (op === "EXPIRE") {
        const cur = store.get(k);
        if (!cur) return 0;
        cur.exp = t + Number(arg) * 1000;
        return 1;
      }
      throw new Error(`unexpected command ${op}`);
    });
    return new Response(JSON.stringify(results.map((result) => ({ result }))), { status: 200 });
  });
  return { fetchFn, calls, store };
}

describe("Upstash limiter", () => {
  const env = { UPSTASH_REDIS_REST_URL: "https://eu1-test.upstash.io/", UPSTASH_REDIS_REST_TOKEN: "tok_secret" };

  it("POSTs INCR/TTL then EXPIRE to /pipeline with a Bearer token", async () => {
    const up = fakeUpstash();
    const rl = createRateLimiter({ now, fetch: up.fetchFn as unknown as typeof fetch, env });
    expect((await rl.check("9.9.9.9")).allowed).toBe(true);

    expect(up.calls[0].url).toBe("https://eu1-test.upstash.io/pipeline");
    expect(up.calls[0].init.method).toBe("POST");
    expect((up.calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer tok_secret");
    expect(up.calls[0].cmds).toEqual([["INCR", "rl:min:9.9.9.9"], ["TTL", "rl:min:9.9.9.9"]]);
    expect(up.calls[1].cmds).toEqual([["EXPIRE", "rl:min:9.9.9.9", 60]]);
    expect(up.calls[2].cmds).toEqual([["INCR", "rl:day:9.9.9.9"], ["TTL", "rl:day:9.9.9.9"]]);
    expect(up.calls[3].cmds).toEqual([["EXPIRE", "rl:day:9.9.9.9", 86_400]]);
  });

  it("denies the 6th request in a minute using the key TTL as retryAfter", async () => {
    const up = fakeUpstash();
    const rl = createRateLimiter({ now, fetch: up.fetchFn as unknown as typeof fetch, env });
    for (let i = 0; i < 5; i++) expect((await rl.check("ip")).allowed).toBe(true);
    t += 20_000;
    const v = await rl.check("ip");
    expect(v).toMatchObject({ allowed: false, retryAfter: 40 });
  });

  it("resets after the window expires and does not touch the daily counter on a burst denial", async () => {
    const up = fakeUpstash();
    const rl = createRateLimiter({ now, fetch: up.fetchFn as unknown as typeof fetch, env });
    for (let i = 0; i < 5; i++) await rl.check("ip");
    expect(up.store.get("rl:day:ip")?.n).toBe(5);
    await rl.check("ip"); // denied
    expect(up.store.get("rl:day:ip")?.n).toBe(5);
    t += 61_000;
    expect((await rl.check("ip")).allowed).toBe(true);
  });

  it("denies the 11th request in a day", async () => {
    const up = fakeUpstash();
    const rl = createRateLimiter({ now, fetch: up.fetchFn as unknown as typeof fetch, env });
    for (let burst = 0; burst < 2; burst++) {
      for (let i = 0; i < 5; i++) expect((await rl.check("ip")).allowed).toBe(true);
      t += 61_000;
    }
    const v = await rl.check("ip");
    expect(v.allowed).toBe(false);
    expect(v.retryAfter).toBeGreaterThan(60);
  });

  it("uses Upstash only when both env vars are set", async () => {
    const up = fakeUpstash();
    const rl = createRateLimiter({
      now,
      fetch: up.fetchFn as unknown as typeof fetch,
      env: { UPSTASH_REDIS_REST_URL: "https://eu1-test.upstash.io" },
    });
    expect((await rl.check("ip")).allowed).toBe(true);
    expect(up.fetchFn).not.toHaveBeenCalled();
  });
});

describe("Upstash failure falls back to memory", () => {
  const env = { UPSTASH_REDIS_REST_URL: "https://eu1-test.upstash.io", UPSTASH_REDIS_REST_TOKEN: "tok_secret" };
  let errSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => errSpy.mockRestore());

  it("still enforces 5/min in memory when Upstash answers HTTP 500", async () => {
    const f = vi.fn(async () => new Response("nope", { status: 500 }));
    const rl = createRateLimiter({ now, fetch: f as unknown as typeof fetch, env });
    for (let i = 0; i < 5; i++) expect((await rl.check("ip")).allowed).toBe(true);
    expect((await rl.check("ip")).allowed).toBe(false);
    expect(f).toHaveBeenCalled();
  });

  it("falls back when fetch rejects, and logs only a message string without the token", async () => {
    const f = vi.fn(async () => {
      throw new Error("socket hang up");
    });
    const rl = createRateLimiter({ now, fetch: f as unknown as typeof fetch, env });
    expect((await rl.check("ip")).allowed).toBe(true);
    expect(errSpy).toHaveBeenCalled();
    for (const call of errSpy.mock.calls) {
      for (const arg of call) expect(typeof arg).toBe("string");
      expect(call.join(" ")).toContain("socket hang up");
      expect(call.join(" ")).not.toContain("tok_secret");
    }
  });

  it("falls back on an Upstash per-command error payload", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify([{ error: "WRONGPASS" }]), { status: 200 }));
    const rl = createRateLimiter({ now, fetch: f as unknown as typeof fetch, env });
    expect((await rl.check("ip")).allowed).toBe(true);
    expect(errSpy.mock.calls.flat().join(" ")).toContain("WRONGPASS");
  });
});
