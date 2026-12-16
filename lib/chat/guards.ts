/* Pure request guards for the chat relay. Nothing here touches the network or
   process state: callers pass headers, requests and env in. */

const ALLOWED_ORIGINS_BUILTIN = [
  "https://kerimsmailbegovic.ba",
  "https://www.kerimsmailbegovic.ba",
  /* The live site until the .ba domain is bought. Without it the chat on
     the only public address answered every message with 403. */
  "https://kerimsmailbegovic.vercel.app",
];
const DEV_ORIGIN = "http://localhost:3002";

/* Vercel sets these on every deployment (bare hostnames, no scheme): the
   deployment's own URL and its branch alias. They let each preview talk to
   its own chat route without a hand-kept ALLOWED_ORIGINS list, which went
   stale with every new preview. Only Vercel writes them, so they never open
   the route to a foreign site. */
const VERCEL_SELF = ["VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"] as const;

export type GuardEnv = {
  NODE_ENV?: string;
  ALLOWED_ORIGINS?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
};

/* Only headers the hosting platform sets itself are trusted. X-Forwarded-For
   is client-appendable, so a caller could rotate it to dodge the limit. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export function isAllowedOrigin(origin: string | null, env: GuardEnv): boolean {
  if (!origin) return false;
  const allowed = new Set(ALLOWED_ORIGINS_BUILTIN);
  for (const o of (env.ALLOWED_ORIGINS ?? "").split(",")) {
    const v = o.trim().replace(/\/+$/, "");
    if (v) allowed.add(v);
  }
  for (const key of VERCEL_SELF) {
    const host = env[key]?.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
    if (host) allowed.add(`https://${host}`);
  }
  if (env.NODE_ENV !== "production") allowed.add(DEV_ORIGIN);
  return allowed.has(origin);
}

export type CappedJson =
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 413 | 415 };

/** Reads the body as text, giving up (null) once it exceeds `max` bytes. */
async function readCappedText(req: Request, max: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** 415 unless JSON, 413 over `max` bytes (declared or streamed), 400 if unparsable. */
export async function readCappedJson(req: Request, max: number): Promise<CappedJson> {
  const ctype = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (ctype !== "application/json") return { ok: false, status: 415 };

  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > max) return { ok: false, status: 413 };

  const text = await readCappedText(req, max);
  if (text === null) return { ok: false, status: 413 };

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 400 };
  }
}
