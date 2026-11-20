/* Per-client rate limiting for the chat relay: 5 per minute, 10 per 24 hours.

   When UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are both set the
   counters live in Upstash Redis (shared by every serverless instance), called
   over its REST API with fetch. Without them, or if Upstash cannot be reached,
   counters live in this process's memory — each instance then keeps its own
   count and a redeploy resets it, which weakens the bound but never removes it.

   Fixed windows: one counter per client per tier, created on first use with an
   expiry equal to the window. The minute tier is checked first and a request it
   rejects does not touch the daily counter. */

const MINUTE_S = 60;
const DAY_S = 24 * 60 * 60;
const MAX_BURST = 5;
const MAX_DAILY = 10;

const MSG_BURST = "Previše poruka u kratkom vremenu. Pokušajte za minutu.";
const MSG_DAILY =
  "Dostigli ste dnevni limit poruka. Pokušajte ponovo sutra ili nazovite ured Općine.";

/** `error` (a citizen-facing message) and `retryAfter` (seconds) are set only when `allowed` is false. */
export type LimitVerdict = { allowed: boolean; error?: string; retryAfter?: number };

export type RateLimiterDeps = {
  now?: () => number;
  fetch?: typeof fetch;
  env?: Record<string, string | undefined>;
};

function errMsg(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

type Cmd = (string | number)[];
type Fetch = typeof fetch;

/* ------------------------------------------------------------- Upstash --- */

async function upstash(doFetch: Fetch, base: string, token: string, cmds: Cmd[]): Promise<unknown[]> {
  const res = await doFetch(`${base.replace(/\/+$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    signal: AbortSignal.timeout(2500),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((o) => {
    if (o.error) throw new Error(`Upstash: ${o.error}`);
    return o.result;
  });
}

/** Increments the counter for `key`, starting its expiry on first use. Returns [count, secondsLeft]. */
async function bump(doFetch: Fetch, base: string, token: string, key: string, windowS: number): Promise<[number, number]> {
  const [count, ttl] = (await upstash(doFetch, base, token, [["INCR", key], ["TTL", key]])) as [number, number];
  if (count === 1 || ttl < 0) {
    await upstash(doFetch, base, token, [["EXPIRE", key, windowS]]);
    return [count, windowS];
  }
  return [count, ttl];
}

async function checkUpstash(doFetch: Fetch, base: string, token: string, ip: string): Promise<LimitVerdict> {
  const [burst, burstTtl] = await bump(doFetch, base, token, `rl:min:${ip}`, MINUTE_S);
  if (burst > MAX_BURST) return { allowed: false, error: MSG_BURST, retryAfter: Math.max(1, burstTtl) };
  const [daily, dailyTtl] = await bump(doFetch, base, token, `rl:day:${ip}`, DAY_S);
  if (daily > MAX_DAILY) return { allowed: false, error: MSG_DAILY, retryAfter: Math.max(1, dailyTtl) };
  return { allowed: true };
}

/* -------------------------------------------------------------- Memory --- */

function createMemoryStore(now: () => number) {
  const buckets = new Map<string, number[]>();

  /* Without pruning this Map is an unbounded memory leak. */
  function prune(t: number) {
    for (const [ip, hits] of buckets) {
      const kept = hits.filter((h) => t - h < DAY_S * 1000);
      if (kept.length) buckets.set(ip, kept);
      else buckets.delete(ip);
    }
  }

  return function check(ip: string): LimitVerdict {
    const t = now();
    prune(t);
    const hits = buckets.get(ip) ?? [];
    if (hits.filter((h) => t - h < MINUTE_S * 1000).length >= MAX_BURST) {
      return { allowed: false, error: MSG_BURST, retryAfter: MINUTE_S };
    }
    if (hits.length >= MAX_DAILY) {
      return { allowed: false, error: MSG_DAILY, retryAfter: 3600 };
    }
    hits.push(t);
    buckets.set(ip, hits);
    return { allowed: true };
  };
}

/* ----------------------------------------------------------------- API --- */

/** A limiter with its own memory counters. `env` is read on every check. */
export function createRateLimiter(deps: RateLimiterDeps = {}) {
  const now = deps.now ?? Date.now;
  const doFetch: Fetch = deps.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const env = deps.env ?? process.env;
  const checkMemory = createMemoryStore(now);

  return {
    /** Records one attempt for `ip` and says whether it may proceed. */
    async check(ip: string): Promise<LimitVerdict> {
      const base = env.UPSTASH_REDIS_REST_URL;
      const token = env.UPSTASH_REDIS_REST_TOKEN;
      if (base && token) {
        try {
          return await checkUpstash(doFetch, base, token, ip);
        } catch (err) {
          console.error("[chat] Rate-limit store unavailable, using memory:", errMsg(err));
        }
      }
      return checkMemory(ip);
    },
  };
}

const shared = createRateLimiter();

/** Records one attempt for `ip` on the process-wide limiter. */
export const checkRateLimit = (ip: string) => shared.check(ip);
