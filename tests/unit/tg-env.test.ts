import { describe, expect, it } from "vitest";
import { resolveTelegram } from "@/lib/chat/telegram-env";

const PROD = { TELEGRAM_BOT_TOKEN: "prod-token", TELEGRAM_CHAT_ID: "111" };
const DEV = { TELEGRAM_BOT_TOKEN_OVERRIDE: "dev-token", TELEGRAM_CHAT_ID_OVERRIDE: "222" };

describe("resolveTelegram", () => {
  it("uses the override pair in test mode", () => {
    expect(resolveTelegram(DEV)).toEqual({ token: "dev-token", chatId: "222", test: true });
  });
  it("override token without override chat id is not configured (no mixing)", () => {
    expect(resolveTelegram({ ...PROD, TELEGRAM_BOT_TOKEN_OVERRIDE: "dev-token" })).toBeNull();
    expect(resolveTelegram({ TELEGRAM_BOT_TOKEN_OVERRIDE: "dev-token" })).toBeNull();
  });
  it("uses the prod pair when no override", () => {
    expect(resolveTelegram(PROD)).toEqual({ token: "prod-token", chatId: "111", test: false });
  });
  it("prod token without chat id is not configured", () => {
    expect(resolveTelegram({ TELEGRAM_BOT_TOKEN: "prod-token" })).toBeNull();
    expect(resolveTelegram({ TELEGRAM_CHAT_ID: "111" })).toBeNull();
  });
  it("nothing set is not configured", () => {
    expect(resolveTelegram({})).toBeNull();
  });
  it("whitespace-only values count as empty", () => {
    expect(resolveTelegram({ ...PROD, TELEGRAM_BOT_TOKEN_OVERRIDE: "  ", TELEGRAM_CHAT_ID_OVERRIDE: " " })).toEqual({
      token: "prod-token", chatId: "111", test: false,
    });
    expect(resolveTelegram({ TELEGRAM_BOT_TOKEN: " ", TELEGRAM_CHAT_ID: "111" })).toBeNull();
    expect(resolveTelegram({ ...DEV, TELEGRAM_CHAT_ID_OVERRIDE: "  " })).toBeNull();
  });
  it("override wins over prod", () => {
    expect(resolveTelegram({ ...PROD, ...DEV })).toEqual({ token: "dev-token", chatId: "222", test: true });
  });
  it("trims values", () => {
    expect(resolveTelegram({ TELEGRAM_BOT_TOKEN: " t ", TELEGRAM_CHAT_ID: " 1 " })).toEqual({ token: "t", chatId: "1", test: false });
  });
});
