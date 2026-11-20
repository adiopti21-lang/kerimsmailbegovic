/* Local stand-ins for Web3Forms, Slack, Telegram and the site's /api/chat
   route. Used ONLY by selfcheck.mjs to prove the .int tests work without real
   services. Each stub listens on a random free loopback port.

   mode "ok"   : every service answers with its documented success shape and
                 checks what it receives (key, token, chat id, [TEST] marker).
   mode "fail" : every service answers like it is misconfigured.
   mode "plan" : like "ok", but Web3Forms refuses server-side submissions, as
                 it does on plans without API access (the I1.02 setup finding). */

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export type Mode = "ok" | "fail" | "plan";

export const FAKE = {
  key: "00000000-0000-4000-8000-000000000000",
  botToken: "123456:FAKE-TOKEN",
  chatId: "424242",
};

type Hits = { web3forms: number; slack: number; telegram: number; site: number };

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

function send(res: ServerResponse, status: number, body: unknown) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, { "Content-Type": typeof body === "string" ? "text/plain" : "application/json" });
  res.end(text);
}

function listen(server: Server): Promise<number> {
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port))
  );
}

export async function startStubs(mode: Mode) {
  const hits: Hits = { web3forms: 0, slack: 0, telegram: 0, site: 0 };
  const servers: Server[] = [];
  const make = (fn: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>) => {
    const s = createServer((req, res) => {
      Promise.resolve(fn(req, res)).catch(() => send(res, 500, "stub error"));
    });
    servers.push(s);
    return s;
  };

  const web3forms = make(async (req, res) => {
    hits.web3forms++;
    const body = JSON.parse((await readBody(req)) || "{}");
    if (mode === "plan") {
      return send(res, 403, { success: false, message: "Server side submissions are not allowed on this plan." });
    }
    const valid =
      mode !== "fail" &&
      body.access_key === FAKE.key &&
      String(body.subject).startsWith("[TEST]") &&
      typeof body.email === "string" &&
      typeof body.message === "string";
    if (valid) return send(res, 200, { success: true, message: "Email sent successfully!" });
    send(res, 400, { success: false, message: "Invalid access key" });
  });

  const slack = make(async (req, res) => {
    hits.slack++;
    const body = JSON.parse((await readBody(req)) || "{}");
    if (mode !== "fail" && String(body.text).startsWith("[TEST]")) return send(res, 200, "ok");
    send(res, 404, "no_service");
  });

  const telegram = make(async (req, res) => {
    const isSend = req.url?.endsWith("/sendMessage") ?? false;
    if (isSend) hits.telegram++;
    const body = JSON.parse((await readBody(req)) || "{}");
    const prefix = `/bot${FAKE.botToken}/`;
    if (mode !== "fail" && req.url === `${prefix}getMe`) {
      return send(res, 200, { ok: true, result: { id: 123456, is_bot: true, first_name: "stub", username: "stub_bot" } });
    }
    if (mode !== "fail" && req.url === `${prefix}sendMessage` && body.chat_id === FAKE.chatId && String(body.text).startsWith("[TEST]")) {
      return send(res, 200, { ok: true, result: { message_id: 7, date: 1, chat: { id: Number(FAKE.chatId) }, text: body.text } });
    }
    send(res, 401, { ok: false, error_code: 401, description: "Unauthorized" });
  });

  /* Mirrors the contract of app/api/chat/route.ts that the tests rely on:
     Origin allowlist (403), JSON content type (415), message >= 5 chars (400),
     relay to Slack (200 {ok, messageId} or 502). */
  let siteOrigin = "";
  const site = make(async (req, res) => {
    hits.site++;
    const raw = await readBody(req);
    if (mode === "fail") return send(res, 502, { error: "Slanje nije uspjelo. Pokušajte ponovo." });
    if (req.headers.origin !== siteOrigin) return send(res, 403, { error: "Zahtjev nije dozvoljen." });
    if (!String(req.headers["content-type"]).startsWith("application/json")) return send(res, 415, { error: "Neispravan zahtjev." });
    const body = JSON.parse(raw || "{}");
    if (String(body.message ?? "").trim().length < 5) return send(res, 400, { error: "Poruka je prekratka." });
    const r = await fetch(slackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: String(body.message) }),
    });
    if (!r.ok) return send(res, 502, { error: "Slanje nije uspjelo. Pokušajte ponovo." });
    send(res, 200, { ok: true, messageId: `msg_${Date.now().toString(36)}` });
  });
  let slackUrl = "";

  const [pWeb, pSlack, pTg, pSite] = await Promise.all([web3forms, slack, telegram, site].map(listen));
  const base = (p: number) => `http://127.0.0.1:${p}`;
  siteOrigin = base(pSite);
  slackUrl = `${base(pSlack)}/services/T0000/B0000/FAKEFAKEFAKE`;

  return {
    hits,
    env: {
      INT_SEND: "1",
      INT_ALLOW_LOCAL: "1",
      WEB3FORMS_KEY: FAKE.key,
      WEB3FORMS_URL: `${base(pWeb)}/submit`,
      SLACK_WEBHOOK_URL: slackUrl,
      TELEGRAM_API: base(pTg),
      TELEGRAM_BOT_TOKEN: FAKE.botToken,
      TELEGRAM_CHAT_ID: FAKE.chatId,
      CHAT_BASE_URL: base(pSite),
    },
    async close() {
      for (const s of servers) {
        s.closeAllConnections();
        await new Promise<void>((r) => s.close(() => r()));
      }
    },
  };
}
