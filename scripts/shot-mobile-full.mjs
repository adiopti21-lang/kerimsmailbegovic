/* Full-page mobile capture, sliced into readable strips.

   A single fullPage screenshot of a 6000px page is unreadable when scaled to
   fit. This walks the page a viewport at a time so every band can actually be
   inspected for overflow, collision and stranded content.

   Also reports any element wider than the viewport — horizontal overflow is
   the usual cause of "content floating in weird places" on a phone.

   Run: node scripts/shot-mobile-full.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const W = 390;
const H = 844;

await mkdir("./.shots/mobile", { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

// ?intro=0 — this audits the site's mobile layout, not the intro.
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.evaluate(() =>
  Promise.race([
    Promise.all(
      [...document.images]
        .filter((i) => !i.complete)
        .map((i) => new Promise((r) => (i.onload = i.onerror = r)))
    ),
    new Promise((r) => setTimeout(r, 6000)),
  ])
);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(2200);

/* --- horizontal overflow audit --- */
const overflow = await page.evaluate((vw) => {
  const bad = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // Ignore decorative layers that are intentionally oversized.
    if (el.closest('[aria-hidden="true"]')) continue;
    if (r.right > vw + 1 || r.left < -1) {
      bad.push({
        tag: el.tagName,
        cls: String(el.className).slice(0, 60),
        left: Math.round(r.left),
        right: Math.round(r.right),
      });
    }
  }
  return {
    docScrollW: document.documentElement.scrollWidth,
    viewportW: vw,
    offenders: bad.slice(0, 12),
    total: bad.length,
  };
}, W);

console.log("\n--- horizontal overflow audit ---");
console.log(`document scrollWidth: ${overflow.docScrollW} (viewport ${overflow.viewportW})`);
console.log(`elements past the edge: ${overflow.total}`);
overflow.offenders.forEach((o) =>
  console.log(`  ${o.tag}.${o.cls}  [${o.left} .. ${o.right}]`)
);

/* --- walk the page --- */
const height = await page.evaluate(() => document.body.scrollHeight);
const steps = Math.ceil(height / H);
console.log(`\npage height ${height}px -> ${steps} screens`);

for (let i = 0; i < steps; i++) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), i * H);
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  );
  await page.waitForTimeout(900);
  await page.screenshot({
    path: `./.shots/mobile/${String(i + 1).padStart(2, "0")}.png`,
  });
}

console.log(`captured ${steps} screens -> .shots/mobile/`);
await browser.close();
