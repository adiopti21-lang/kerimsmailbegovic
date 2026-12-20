/* Dijagnostika: koji se scroll/scrollend događaji stvarno dese poslije wheel-a.
   Run: node scripts/diag-scrollend.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(2500);

await page.evaluate(() => {
  window.__ev = [];
  const t0 = performance.now();
  for (const [target, tn] of [[document, "doc"], [window, "win"]]) {
    for (const n of ["scroll", "scrollend"]) {
      target.addEventListener(n, () =>
        window.__ev.push(`${Math.round(performance.now() - t0)}ms ${tn}:${n}`),
      );
    }
  }
  const s = document.querySelector(".sk-stage");
  new MutationObserver(() =>
    window.__ev.push(
      `${Math.round(performance.now() - t0)}ms data-moving=${s.hasAttribute("data-moving")}`,
    ),
  ).observe(s, { attributes: true });
});

await page.mouse.move(700, 400);
for (const dy of [300, 300, -200]) {
  await page.mouse.wheel(0, dy);
  await page.waitForTimeout(80);
}
await page.waitForTimeout(3000);

const ev = await page.evaluate(() => window.__ev);
console.log("onscrollend in window:", await page.evaluate(() => "onscrollend" in window));
console.log(`events: ${ev.length}`);
console.log(ev.slice(0, 6).join("\n"));
console.log("...");
console.log(ev.slice(-8).join("\n"));
await browser.close();
