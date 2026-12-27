/* Pure request guards for the chat relay. Nothing here touches the network or
   process state: callers pass headers, requests and env in. */

const ALLOWED_ORIGINS_BUILTIN = [
  "https://smailbegovic.ba",
  "https://www.smailbegovic.ba",
  "https://kerimsmailbegovic.ba",
  "https://kerimsmailbegovic.ba",
  "https://workers.dev",
];
const DEV_ORIGIN = "http://localhost:3002";

export type GuardEnv = {
  NODE_ENV?: string;
  ALLOWED_ORIGINS?: string;
};

/* Only headers the hosting platform sets itself are trusted. Cloudflare sets
   cf-connecting-ip on every incoming request and strips client-spoofed values. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-real-ip")?.trim() ||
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
