/* Why is the phone page not animating in?

   Loads the page in a phone context, captures every console message and
   page error, then asks the live DOM: did React hydrate (is the chat
   launcher mounted)? what is the hero headline's computed opacity? did the
   hand-off hook release (`go`)? This separates "JS crashed" from "JS ran
   but the entrance is held" from "the screenshot was just early".

   Run: node scripts/diag-phone.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

const logs = [];
page.on("console", (m) => logs.push(`[console.${m.type()}] ${m.text().slice(0, 300)}`));
page.on("pageerror", (e) => logs.push(`[PAGEERROR] ${e.message.slice(0, 400)}`));
page.on("requestfailed", (r) => logs.push(`[REQFAIL] ${r.url()} ${r.failure()?.errorText}`));

await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(5000);

const state = await page.evaluate(() => {
  const h1 = document.querySelector("h1");
  const header = document.querySelector("header");
  const chat = document.querySelector('[aria-label*="Pitajte"], button[class*="chat"], [data-chat-launcher]');
  const qn = document.querySelector('nav[aria-label="Brzi pregled"]');
  const journey = document.querySelector("[data-journey]");
  const cs = (el) => (el ? getComputedStyle(el) : null);
  return {
    hydratedHint: !!document.querySelector("[data-reactroot], #__next, [data-nextjs-scroll-focus-boundary]") || !!window.__NEXT_DATA__ || typeof window.next !== "undefined",
    h1: h1 ? { opacity: cs(h1).opacity, text: h1.textContent.trim().slice(0, 40) } : null,
    h1Word: (() => { const s = h1?.querySelector("span span"); return s ? { transform: cs(s).transform, opacity: cs(s).opacity } : null; })(),
    header: header ? { transform: cs(header).transform, opacity: cs(header).opacity } : null,
    chatMounted: !!chat,
    qn: qn ? { opacity: cs(qn).opacity, transform: cs(qn).transform } : null,
    journey: journey ? { parentOpacity: cs(journey.parentElement).opacity } : null,
    bodyOverflow: cs(document.body).overflow,
    themeAttr: document.documentElement.getAttribute("data-theme"),
    nextErrorOverlay: !!document.querySelector("nextjs-portal"),
  };
});

console.log("\n=== DOM state @5s ===");
console.log(JSON.stringify(state, null, 2));
console.log("\n=== console / errors ===");
if (!logs.length) console.log("(none)");
for (const l of logs) console.log(l);
await browser.close();
