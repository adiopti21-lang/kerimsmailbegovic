import { SLACK_SECTION_CHARS } from "./limits";

export type ChatRecord = Record<string, string>;

const LABEL = {
  name: "Ime",
  contact: "Kontakt",
  location: "Lokacija",
  origin: "Izvor",
  question: "Pitanje",
} as const;

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Telegram HTML body for one citizen message; test mode (dev bot) prefixes "[TEST] ". */
export function telegramText(r: ChatRecord, test = false): string {
  return [
    `${test ? "[TEST] " : ""}<b>${escapeHtml(r.kind)}</b>`,
    "",
    `<b>${LABEL.name}:</b> ${escapeHtml(r.name)}`,
    `<b>${LABEL.contact}:</b> ${escapeHtml(r.contact)}`,
    `<b>${LABEL.location}:</b> ${escapeHtml(r.neighbourhood)}`,
    "",
    escapeHtml(r.message),
    "",
    `<code>${r.messageId}</code>`,
  ].join("\n");
}

function chunks(s: string, size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size));
  return out.length ? out : [""];
}

/** Slack Block Kit blocks; the message body is split over section blocks. */
export function slackBlocks(r: ChatRecord) {
  return [
    { type: "header", text: { type: "plain_text", text: r.kind, emoji: false } },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*${LABEL.name}:*\n${r.name}` },
        { type: "mrkdwn", text: `*${LABEL.contact}:*\n${r.contact}` },
        { type: "mrkdwn", text: `*${LABEL.location}:*\n${r.neighbourhood}` },
        { type: "mrkdwn", text: `*${LABEL.origin}:*\n${r.origin}` },
      ],
    },
    ...chunks(r.message, SLACK_SECTION_CHARS).map((part, i) => ({
      type: "section",
      text: { type: "mrkdwn", text: i === 0 ? `*${LABEL.question}:*\n${part}` : part },
    })),
    {
      type: "context",
      elements: [{ type: "mrkdwn", text: `\`${r.messageId}\` · ${r.receivedAt}` }],
    },
  ];
}
