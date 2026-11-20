/* One limit for the widget textarea and the API. Telegram caps a message at
   4096 visible characters; the relay adds a kind line, three labelled fields
   (120 + 160 + 120 chars at most) and the message id around the body, so the
   body stops at 3500. */
export const MAX_MESSAGE_CHARS = 3500;
export const MIN_MESSAGE_CHARS = 5;
/* Counter turns to a warning once this few characters remain. */
export const WARN_REMAINING_CHARS = 200;

/* Slack section text is capped at 3000; stay clear of it. */
export const SLACK_SECTION_CHARS = 2900;
