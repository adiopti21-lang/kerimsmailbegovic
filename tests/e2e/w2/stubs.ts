import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

/* Local stand-ins for the two outside services the chat relay talks to.
   Both listen on 127.0.0.1 and are driven over plain HTTP so tests (and a human with curl) can inspect them.

   Slack  :3212  POST /slack      records the body, answers per mode (ok | 500 | drop)
                 GET /_log        recorded bodies      DELETE /_log   clears + resets mode
                 POST /_mode      {"mode": "ok"|"500"|"drop"}
   Upstash :3222 POST /           one command  ["INCR","k"]        -> {"result": n}
                 POST /pipeline   [[cmd],[cmd]]                     -> [{"result": n}, ...]
                 GET /_keys       {key: {value, ttl}}   POST /_flush   clears
                 POST /_expire?prefix=rl:min   drops keys with that prefix (simulates the window ending)
   Upstash requires `Authorization: Bearer test`; anything else is 401. */

export const SLACK_PORT = 3212;
export const UPSTASH_PORT = 3222;
export const UPSTASH_TOKEN = "test";

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((res) => {
    let s = "";
    req.on("data", (d) => (s += d));
    req.on("end", () => res(s));
  });
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function listen(server: Server, port: number): Promise<void> {
  return new Promise((res, rej) => {
    server.once("error", rej);
    server.listen(port, "127.0.0.1", () => res());
  });
}

/* ------------------------------------------------------------------ Slack */

export type SlackMode = "ok" | "500" | "drop";

function makeSlack() {
  let log: unknown[] = [];
  let mode: SlackMode = "ok";
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname === "/_log") {
      if (req.method === "DELETE") { log = []; mode = "ok"; return json(res, 200, { ok: true }); }
      return json(res, 200, log);
    }
    if (url.pathname === "/_mode" && req.method === "POST") {
      mode = JSON.parse((await readBody(req)) || "{}").mode ?? "ok";
      return json(res, 200, { mode });
    }
    if (url.pathname === "/slack" && req.method === "POST") {
      const raw = await readBody(req);
      let body: unknown = raw;
      try { body = JSON.parse(raw); } catch {}
      log.push(body);
      if (mode === "drop") { req.socket.destroy(); return; }
      if (mode === "500") { res.writeHead(500); return void res.end("boom"); }
      res.writeHead(200); return void res.end("ok");
    }
    res.writeHead(404); res.end();
  });
  return server;
}

/* ---------------------------------------------------------------- Upstash */

type Entry = { value: number; expiresAt: number | null };

function makeUpstash() {
  const store = new Map<string, Entry>();
  const live = (k: string): Entry | undefined => {
    const e = store.get(k);
    if (e && e.expiresAt !== null && e.expiresAt <= Date.now()) { store.delete(k); return undefined; }
    return e;
  };
  function run(cmd: unknown[]): unknown {
    const [name, key, arg] = cmd as [string, string, string | number];
    switch (String(name).toUpperCase()) {
      case "INCR": {
        const e = live(key) ?? { value: 0, expiresAt: null };
        e.value += 1; store.set(key, e); return e.value;
      }
      case "EXPIRE": {
        const e = live(key); if (!e) return 0;
        e.expiresAt = Date.now() + Number(arg) * 1000; return 1;
      }
      case "TTL": {
        const e = live(key); if (!e) return -2;
        return e.expiresAt === null ? -1 : Math.max(0, Math.ceil((e.expiresAt - Date.now()) / 1000));
      }
      case "GET": { const e = live(key); return e ? String(e.value) : null; }
      case "DEL": return store.delete(key) ? 1 : 0;
      default: throw new Error(`ERR unknown command '${name}'`);
    }
  }
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname === "/_keys") {
      const out: Record<string, { value: number; ttl: number }> = {};
      for (const k of [...store.keys()]) { const e = live(k); if (e) out[k] = { value: e.value, ttl: e.expiresAt === null ? -1 : Math.ceil((e.expiresAt - Date.now()) / 1000) }; }
      return json(res, 200, out);
    }
    if (url.pathname === "/_flush") { store.clear(); return json(res, 200, { ok: true }); }
    if (url.pathname === "/_expire") {
      const prefix = url.searchParams.get("prefix") ?? "";
      let n = 0;
      for (const k of [...store.keys()]) if (k.startsWith(prefix)) { store.delete(k); n++; }
      return json(res, 200, { expired: n });
    }
    if (req.headers.authorization !== `Bearer ${UPSTASH_TOKEN}`) return json(res, 401, { error: "Unauthorized" });
    if (req.method !== "POST") return json(res, 405, { error: "method" });
    let body: unknown;
    try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: "bad json" }); }
    try {
      if (url.pathname === "/pipeline") return json(res, 200, (body as unknown[][]).map((c) => ({ result: run(c) })));
      if (url.pathname === "/") return json(res, 200, { result: run(body as unknown[]) });
    } catch (e) { return json(res, 400, { error: (e as Error).message }); }
    json(res, 404, { error: "not found" });
  });
  return server;
}

/* ------------------------------------------------------------------- API */

export type Stubs = {
  slackUrl: string;
  upstashUrl: string;
  slackLog: () => Promise<any[]>;
  setSlackMode: (m: SlackMode) => Promise<void>;
  upstashKeys: () => Promise<Record<string, { value: number; ttl: number }>>;
  expire: (prefix: string) => Promise<number>;
  reset: () => Promise<void>;
  stop: () => Promise<void>;
};

export async function startStubs(): Promise<Stubs> {
  const slack = makeSlack();
  const upstash = makeUpstash();
  await listen(slack, SLACK_PORT);
  await listen(upstash, UPSTASH_PORT);
  const s = `http://127.0.0.1:${SLACK_PORT}`;
  const u = `http://127.0.0.1:${UPSTASH_PORT}`;
  const close = (srv: Server) => new Promise<void>((r) => { srv.close(() => r()); srv.closeAllConnections?.(); });
  return {
    slackUrl: `${s}/slack`,
    upstashUrl: u,
    slackLog: async () => (await fetch(`${s}/_log`)).json(),
    setSlackMode: async (mode) => { await fetch(`${s}/_mode`, { method: "POST", body: JSON.stringify({ mode }) }); },
    upstashKeys: async () => (await fetch(`${u}/_keys`)).json(),
    expire: async (prefix) => (await (await fetch(`${u}/_expire?prefix=${encodeURIComponent(prefix)}`, { method: "POST" })).json()).expired,
    reset: async () => { await fetch(`${s}/_log`, { method: "DELETE" }); await fetch(`${u}/_flush`, { method: "POST" }); },
    stop: async () => { await close(slack); await close(upstash); },
  };
}
