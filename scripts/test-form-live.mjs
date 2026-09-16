/* Clicks the real chat widget on the live production site and reports what
   the /api/chat call actually returned. Proves the form works end to end,
   not just that the endpoint answers a hand-made POST.

   Usage: node scripts/test-form-live.mjs [baseUrl] */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.argv[2] ?? "https://kerimsmailbegovic.vercel.app";

const browser = await chromium.launch({ executablePath: CHROME });
/* The intro overlay covers the page and swallows clicks. It opts out entirely
   under reduced motion, which is the honest way to bypass it here — Escape is
   kept as a fallback in case the overlay still mounted. */
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});

/* The verdict comes from the network, not the UI: a success screen with a
   failed request behind it is exactly the bug worth catching. */
let api = null;
page.on("response", async (res) => {
  if (res.url().includes("/api/chat")) {
    api = { status: res.status(), body: await res.text().catch(() => "") };
  }
});

await page.goto(BASE, { waitUntil: "load", timeout: 60_000 });
console.log("1. stranica ucitana");

await page.keyboard.press("Escape");
await page.waitForSelector('[data-intro-stage]', { state: "detached", timeout: 15_000 }).catch(() => {});
console.log("1b. uvodna animacija zatvorena");

await page.click('button[aria-controls="chat-panel"]');
await page.waitForSelector("#chat-panel", { state: "visible", timeout: 15_000 });
console.log("2. widget otvoren");

/* The widget is two steps: the question, then who to reply to. */
await page.fill(
  "#cw-q",
  "Test kroz pravu formu u browseru. Provjera da li poruka stigne na Telegram."
);
await page.getByRole("button", { name: /Nastavite/i }).click();
console.log("3. korak 1 popunjen, presao na kontakt");

await page.fill("#cw-name", "Faruk (test)");
await page.fill("#cw-contact", "faruk1337@gmail.com");
await page.fill("#cw-mz", "Stari Grad");
console.log("4. kontakt popunjen");

await page.getByRole("button", { name: /^Pošalji/i }).click();
console.log("5. kliknuto Posalji");

await page.waitForTimeout(6000);

const panelText = await page.locator("#chat-panel").innerText().catch(() => "");
await page.screenshot({ path: ".shots/form-live-test.png" });

console.log("\n--- REZULTAT ---");
console.log("API odgovor:", api ? `${api.status} ${api.body}` : "NIJEDAN POZIV NA /api/chat");
console.log("Tekst u widgetu:\n" + panelText.slice(0, 400));

await browser.close();
