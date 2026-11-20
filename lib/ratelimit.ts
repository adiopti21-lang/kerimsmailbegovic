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

export type LimitVerdict = { ok: true } | { ok: false; error: string; retryAfter: number };

function errMsg(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

/* ------------------------------------------------------------- Upstash --- */

type Cmd = (string | number)[];

async function upstash(base: string, token: string, cmds: Cmd[]): Promise<unknown[]> {
  const res = await fetch(`${base.replace(/\/+$/, "")}/pipeline`, {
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
async function bump(base: string, token: string, key: string, windowS: number): Promise<[number, number]> {
  const [count, ttl] = (await upstash(base, token, [["INCR", key], ["TTL", key]])) as [number, number];
  if (count === 1 || ttl < 0) {
    await upstash(base, token, [["EXPIRE", key, windowS]]);
    return [count, windowS];
  }
  return [count, ttl];
}

async function checkUpstash(base: string, token: string, ip: string): Promise<LimitVerdict> {
  const [burst, burstTtl] = await bump(base, token, `rl:min:${ip}`, MINUTE_S);
  if (burst > MAX_BURST) return { ok: false, error: MSG_BURST, retryAfter: Math.max(1, burstTtl) };
  const [daily, dailyTtl] = await bump(base, token, `rl:day:${ip}`, DAY_S);
  if (daily > MAX_DAILY) return { ok: false, error: MSG_DAILY, retryAfter: Math.max(1, dailyTtl) };
  return { ok: true };
}

/* -------------------------------------------------------------- Memory --- */

const BUCKETS = new Map<string, number[]>();

/* Without pruning this Map is an unbounded memory leak. */
function prune(now: number) {
  for (const [ip, hits] of BUCKETS) {
    const kept = hits.filter((t) => now - t < DAY_S * 1000);
    if (kept.length) BUCKETS.set(ip, kept);
    else BUCKETS.delete(ip);
  }
}

function checkMemory(ip: string): LimitVerdict {
  const now = Date.now();
  prune(now);
  const hits = BUCKETS.get(ip) ?? [];
  if (hits.filter((t) => now - t < MINUTE_S * 1000).length >= MAX_BURST) {
    return { ok: false, error: MSG_BURST, retryAfter: MINUTE_S };
  }
  if (hits.length >= MAX_DAILY) {
    return { ok: false, error: MSG_DAILY, retryAfter: 3600 };
  }
  hits.push(now);
  BUCKETS.set(ip, hits);
  return { ok: true };
}

/* ----------------------------------------------------------------- API --- */

/** Records one attempt for `ip` and says whether it may proceed. */
export async function checkRateLimit(ip: string): Promise<LimitVerdict> {
  const base = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (base && token) {
    try {
      return await checkUpstash(base, token, ip);
    } catch (err) {
      console.error("[chat] Rate-limit store unavailable, using memory:", errMsg(err));
    }
  }
  return checkMemory(ip);
}
