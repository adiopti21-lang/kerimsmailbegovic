/* Local stand-ins for Web3Forms, Slack, Telegram and the site's /api/chat
   route. Used ONLY by selfcheck.mjs to prove the .int tests work without real
   services. Each stub listens on a random free loopback port.

   mode "fail": every service answers like it is misconfigured. */

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export type Mode = "ok" | "fail";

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
    await readBody(req);
    send(res, 400, { success: false, message: "Invalid access key" });
  });

  const slack = make(async (req, res) => {
    hits.slack++;
    await readBody(req);
    send(res, 404, "no_service");
  });

  const telegram = make(async (req, res) => {
    if (req.url?.endsWith("/sendMessage")) hits.telegram++;
    await readBody(req);
    send(res, 401, { ok: false, error_code: 401, description: "Unauthorized" });
  });

  const site = make(async (req, res) => {
    hits.site++;
    await readBody(req);
    send(res, 502, { error: "Slanje nije uspjelo. Pokušajte ponovo." });
  });

  const [pWeb, pSlack, pTg, pSite] = await Promise.all([web3forms, slack, telegram, site].map(listen));
  const base = (p: number) => `http://127.0.0.1:${p}`;

  return {
    hits,
    env: {
      INT_SEND: "1",
      INT_ALLOW_LOCAL: "1",
      WEB3FORMS_KEY: FAKE.key,
      WEB3FORMS_URL: `${base(pWeb)}/submit`,
      SLACK_WEBHOOK_URL: `${base(pSlack)}/services/T0000/B0000/FAKEFAKEFAKE`,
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
