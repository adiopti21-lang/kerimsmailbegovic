/* Captures the three areas being reviewed, at the reporter's own full-screen
   size (1906x916) rather than a generic 1280 — the header changes are all
   about how the band uses a wide viewport, so a narrow shot proves nothing.

   Run: node scripts/shot-review.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1906, height: 916 } });

// ?intro=0 or we photograph the intro instead of the page.
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
/* Long enough for the header's staggered entrance to finish — the wordmark's
   last letter lands at ~1.5s and the nav at ~1.3s, and a shorter wait
   photographed them half-arrived. */
await page.waitForTimeout(5000);

await page.screenshot({ path: `${OUT}/1-hero.png` });
console.log("1-hero.png");

for (const [name, sel] of [
  ["2-initiative", "#kontakt"],
  ["3-footer", "footer"],
]) {
  const el = await page.$(sel);
  if (!el) {
    console.log(`${name}: selector ${sel} not found`);
    continue;
  }
  await el.scrollIntoViewIfNeeded();
  // Let the reveal animations and the journey timer settle.
  await page.waitForTimeout(name === "2-initiative" ? 4200 : 1400);
  await el.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${name}.png`);
}

await browser.close();
