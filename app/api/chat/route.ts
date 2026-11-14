import { NextRequest, NextResponse } from "next/server";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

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

/* ---------------------------------------------------------------------------
   RATE LIMITING — two tiers.

   A burst limit alone does not bound anything: 5/minute still permits 7200
   messages a day. Since a human reads every one of these, the daily cap is
   the limit that actually matters; the burst tier only stops a fast script.

     burst       5 / minute       blunt anti-script
     daily      10 / 24h          total messages from one address

   This endpoint is the QUICK channel (day-to-day questions). Formal
   initiatives go through the form (components/InicijativaForm.tsx), which has
   its own path and is not rate-limited here.

   In-memory, so it resets on redeploy. Acceptable at this size and honest
   about it; on a serverless host each instance keeps its own counters, which
   weakens but does not remove the bound. Move to Redis/Upstash keyed the same
   way when this goes to production — see CHATBOT.md.
   ------------------------------------------------------------------------ */

const MINUTE = 60_000;
const DAY = 24 * 60 * 60_000;

const LIMITS = {
  burst: { windowMs: MINUTE, max: 5 },
  daily: { windowMs: DAY, max: 10 },
};

type Bucket = { all: number[] };
const BUCKETS = new Map<string, Bucket>();

/* Without pruning this Map is an unbounded memory leak — every address that
   ever posted would be retained for the life of the process. */
function prune(now: number) {
  for (const [ip, b] of BUCKETS) {
    b.all = b.all.filter((t) => now - t < LIMITS.daily.windowMs);
    if (!b.all.length) BUCKETS.delete(ip);
  }
}

type LimitVerdict = { ok: true } | { ok: false; error: string; retryAfter: number };

function checkAndRecord(ip: string): LimitVerdict {
  const now = Date.now();
  prune(now);

  const b = BUCKETS.get(ip) ?? { all: [] };

  const inBurst = b.all.filter((t) => now - t < LIMITS.burst.windowMs);
  if (inBurst.length >= LIMITS.burst.max) {
    return {
      ok: false,
      error: "Previše poruka u kratkom vremenu. Pokušajte za minutu.",
      retryAfter: 60,
    };
  }

  if (b.all.length >= LIMITS.daily.max) {
    return {
      ok: false,
      error:
        "Dostigli ste dnevni limit poruka. Pokušajte ponovo sutra ili nazovite ured Općine.",
      retryAfter: 3600,
    };
  }

  b.all.push(now);
  BUCKETS.set(ip, b);
  return { ok: true };
}

function clean(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(req: NextRequest) {
  let body: Payload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Neispravan zahtjev." }, { status: 400 });
  }

  /* Silently accept and discard bot submissions — no signal to the spammer. */
  if (clean(body.website, 200)) {
    return NextResponse.json({ ok: true });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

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

  const verdict = checkAndRecord(ip);
  if (!verdict.ok) {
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
    return res.ok;
  } catch (err) {
    console.error("[chat] Slack delivery failed:", err);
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
    return res.ok;
  } catch (err) {
    console.error("[chat] Telegram delivery failed:", err);
    return false;
  }
}
