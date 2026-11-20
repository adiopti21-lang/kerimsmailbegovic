import { describe, expect, it } from "vitest";
import { MAX_MESSAGE_CHARS } from "@/lib/chat/limits";
import { slackBlocks, telegramText } from "@/lib/chat/format";

/* Telegram counts what the reader sees: tags stripped, entities decoded. */
function visible(html: string) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const worst = (over: Record<string, string> = {}) => ({
  messageId: "msg_" + "z".repeat(12) + "_" + "z".repeat(6),
  receivedAt: new Date().toISOString(),
  origin: "chat-widget",
  kind: "Pitanje građanina i inicijativa",
  name: "&".repeat(120),
  contact: "&".repeat(160),
  neighbourhood: "&".repeat(120),
  message: "&".repeat(3500),
  ...over,
});

describe("chat length limit", () => {
  it("is 3500 characters", () => {
    expect(MAX_MESSAGE_CHARS).toBe(3500);
  });

  it("keeps the worst-case Telegram text within 4096 visible characters", () => {
    const text = telegramText(worst({ message: "&".repeat(MAX_MESSAGE_CHARS) }));
    expect(text).toContain("&amp;");
    expect(visible(text).length).toBeLessThanOrEqual(4096);
  });

  it("keeps the worst-case text within 4096 visible characters in test mode", () => {
    const text = telegramText(worst({ message: "&".repeat(MAX_MESSAGE_CHARS) }), true);
    expect(text.startsWith("[TEST] ")).toBe(true);
    expect(visible(text).length).toBeLessThanOrEqual(4096);
  });

  it("adds no prefix outside test mode", () => {
    expect(telegramText(worst())).not.toContain("[TEST]");
  });

  it("escapes markup in every field", () => {
    const text = telegramText(worst({ name: "<b>x</b>", message: "a < b > c" }));
    expect(text).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(text).toContain("a &lt; b &gt; c");
  });

  it("splits the Slack message into section blocks of at most 3000 characters", () => {
    const blocks = slackBlocks(worst({ message: "x".repeat(3500) }));
    const sections = blocks.filter(
      (b: { type: string; text?: { text: string } }) => b.type === "section" && b.text
    ) as { text: { text: string } }[];
    expect(sections.length).toBeGreaterThanOrEqual(2);
    for (const b of blocks as { text?: { text: string }; fields?: { text: string }[] }[]) {
      if (b.text) expect(b.text.text.length).toBeLessThanOrEqual(3000);
      for (const f of b.fields ?? []) expect(f.text.length).toBeLessThanOrEqual(2000);
    }
    const body = sections.map((s) => s.text.text).join("");
    expect((body.match(/x/g) ?? []).length).toBe(3500);
  });
});
