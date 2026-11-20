import { NextResponse } from "next/server";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { clientIp, isAllowedOrigin, readCappedJson } from "@/lib/chat/guards";
import { checkRateLimit } from "@/lib/ratelimit";

/* ============================================================================
   CITIZEN MESSAGE RELAY

   Takes a question from the chat widget or the contact form and pushes it to
   whichever channel is configured, in this order:

     1. SLACK_WEBHOOK_URL     — Slack incoming webhook
     2. TELEGRAM_BOT_TOKEN
        + TELEGRAM_CHAT_ID    — Telegram bot -> Kerim's phone
     3. local JSONL file      — development only, so the UI can be exercised
                                without credentials. Never used in production.

   Nothing is faked: if no channel is configured in production the request
   fails with 503 and the citizen is told the message did not go through,
   rather than being shown a success screen for a message nobody received.

   PHASE 2 (AI draft + approve/edit/send) is not built yet. The message
   payload below already carries a stable `messageId`, which is what an
   approval flow will key on. See CHATBOT.md for the design.
   ========================================================================== */

export const runtime = "nodejs";

type Payload = {
  name?: string;
  contact?: string;
  neighbourhood?: string;
  message?: string;
  origin?: string;
  /* Honeypot: real people never fill this; bots usually do. */
  website?: string;
};

/* Rate limiting lives in lib/ratelimit.ts: 5 per minute and 10 per 24 hours
   per client, in Upstash when configured, in memory otherwise. This endpoint
   is the QUICK channel; formal initiatives go through the form
   (components/InicijativaForm.tsx), which has its own path. */

const MAX_BODY_BYTES = 16_384;

function errMsg(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

function clean(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req.headers.get("origin"), process.env)) {
    return NextResponse.json({ error: "Zahtjev nije dozvoljen." }, { status: 403 });
  }

  const read = await readCappedJson(req, MAX_BODY_BYTES);
  if (!read.ok) {
    const error = read.status === 413 ? "Poruka je preduga." : "Neispravan zahtjev.";
    return NextResponse.json({ error }, { status: read.status });
  }
  if (!read.value || typeof read.value !== "object" || Array.isArray(read.value)) {
    return NextResponse.json({ error: "Neispravan zahtjev." }, { status: 400 });
  }
  const body = read.value as Payload;

  /* Silently accept and discard bot submissions — no signal to the spammer. */
  if (clean(body.website, 200)) {
    return NextResponse.json({ ok: true });
  }

  const ip = clientIp(req.headers);

  const name = clean(body.name, 120);
  const contact = clean(body.contact, 160);
  const neighbourhood = clean(body.neighbourhood, 120);
  const message = clean(body.message, 4000);
  const origin = clean(body.origin, 40) || "chat";

  /* Validate before spending a rate-limit slot — a typo should not burn one
     of the daily messages. */
  if (message.length < 5) {
    return NextResponse.json({ error: "Poruka je prekratka." }, { status: 400 });
  }
  /* clean() truncates, so an over-long message has to be refused on the raw
     value or it would be silently cut to 4000 characters and relayed. */
  if (typeof body.message === "string" && body.message.trim().length > 4000) {
    return NextResponse.json({ error: "Poruka je preduga." }, { status: 400 });
  }

  const verdict = await checkRateLimit(ip);
  if (!verdict.allowed) {
    return NextResponse.json(
      { error: verdict.error },
      { status: 429, headers: { "Retry-After": String(verdict.retryAfter) } }
    );
  }

  const messageId = `msg_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const record = {
    messageId,
    receivedAt: new Date().toISOString(),
    origin,
    kind: "Pitanje građanina",
    name: name || "(nije ostavljeno ime)",
    contact: contact || "(nije ostavljen kontakt)",
    neighbourhood: neighbourhood || "—",
    message,
  };

  /* ---------------------------------------------------------- 1. Slack --- */
  const slack = process.env.SLACK_WEBHOOK_URL;
  if (slack) {
    const ok = await sendSlack(slack, record);
    if (ok) return NextResponse.json({ ok: true, messageId });
    return NextResponse.json(
      { error: "Slanje nije uspjelo. Pokušajte ponovo." },
      { status: 502 }
    );
  }

  /* ------------------------------------------------------- 2. Telegram --- */
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  if (tgToken && tgChat) {
    const ok = await sendTelegram(tgToken, tgChat, record);
    if (ok) return NextResponse.json({ ok: true, messageId });
    return NextResponse.json(
      { error: "Slanje nije uspjelo. Pokušajte ponovo." },
      { status: 502 }
    );
  }

  /* ------------------------------------ 3. Dev-only local file fallback --- */
  if (process.env.NODE_ENV !== "production") {
    const dir = path.join(process.cwd(), ".messages");
    await mkdir(dir, { recursive: true });
    await appendFile(
      path.join(dir, "inbox.jsonl"),
      JSON.stringify(record) + "\n",
      "utf8"
    );
    console.warn(
      `[chat] No SLACK_WEBHOOK_URL or TELEGRAM_* configured. ` +
        `Message ${messageId} written to .messages/inbox.jsonl instead.`
    );
    return NextResponse.json({ ok: true, messageId, delivered: "local-file" });
  }

  console.error("[chat] No delivery channel configured in production.");
  return NextResponse.json(
    {
      error:
        "Kanal za poruke trenutno nije dostupan. Molimo pišite na e-mail iz sekcije Kontakt.",
    },
    { status: 503 }
  );
}

/* ---------------------------------------------------------------- Slack --- */

async function sendSlack(webhook: string, r: Record<string, string>) {
  /* Block Kit rather than plain text: the blocks are already shaped for the
     phase-2 approval flow, where actions get appended to this same message. */
  const payload = {
    text: `${r.kind} — ${r.name}`,
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: r.kind, emoji: false },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Ime:*\n${r.name}` },
          { type: "mrkdwn", text: `*Kontakt:*\n${r.contact}` },
          { type: "mrkdwn", text: `*Lokacija:*\n${r.neighbourhood}` },
          { type: "mrkdwn", text: `*Izvor:*\n${r.origin}` },
        ],
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: `*Pitanje:*\n${r.message}` },
      },
      {
        type: "context",
        elements: [{ type: "mrkdwn", text: `\`${r.messageId}\` · ${r.receivedAt}` }],
      },
    ],
  };

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) console.error("[chat] Slack delivery failed:", `HTTP ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error("[chat] Slack delivery failed:", errMsg(err));
    return false;
  }
}

/* ------------------------------------------------------------- Telegram --- */

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function sendTelegram(
  token: string,
  chatId: string,
  r: Record<string, string>
) {
  const text = [
    `<b>${escapeHtml(r.kind)}</b>`,
    "",
    `<b>Ime:</b> ${escapeHtml(r.name)}`,
    `<b>Kontakt:</b> ${escapeHtml(r.contact)}`,
    `<b>Lokacija:</b> ${escapeHtml(r.neighbourhood)}`,
    "",
    escapeHtml(r.message),
    "",
    `<code>${r.messageId}</code>`,
  ].join("\n");

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );
    if (!res.ok) console.error("[chat] Telegram delivery failed:", `HTTP ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error("[chat] Telegram delivery failed:", errMsg(err));
    return false;
  }
}
