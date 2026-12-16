/* Which Telegram bot to use, chosen only by environment variables.
   Same shape as resolveFormKey: an override (dev bot) wins and marks test
   mode; otherwise the production pair; otherwise not configured.
   Token and chat id always come from the SAME pair, never mixed. */

export type TelegramEnv = Record<string, string | undefined>;

export type TelegramConfig = { token: string; chatId: string; test: boolean };

const clean = (v: string | undefined) => v?.trim() ?? "";

export function resolveTelegram(env: TelegramEnv): TelegramConfig | null {
  const overrideToken = clean(env.TELEGRAM_BOT_TOKEN_OVERRIDE);
  if (overrideToken) {
    const chatId = clean(env.TELEGRAM_CHAT_ID_OVERRIDE);
    return chatId ? { token: overrideToken, chatId, test: true } : null;
  }
  const token = clean(env.TELEGRAM_BOT_TOKEN);
  const chatId = clean(env.TELEGRAM_CHAT_ID);
  return token && chatId ? { token, chatId, test: false } : null;
}
