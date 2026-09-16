/* Hero check across viewport heights.

   The sunset complaint is height-dependent, not width-dependent: object-cover
   only crops vertically once the layer gets tall relative to the photo. So
   this shoots the same page at a short window and at a fullscreen-sized
   viewport and puts them side by side.

   Run: node scripts/shot-hero.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const SIZES = [
  { name: "windowed-1024x700", width: 1024, height: 700 },
  { name: "fullhd-1920x1080", width: 1920, height: 1080 },
  { name: "tall-1512x1400", width: 1512, height: 1400 },
];

const browser = await chromium.launch({ executablePath: CHROME });

for (const s of SIZES) {
  const page = await browser.newPage({
    viewport: { width: s.width, height: s.height },
    deviceScaleFactor: 1,
  });
  // ?intro=0 — this script is for the SITE hero; the intro has its own.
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
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `./.shots/hero-${s.name}.png` });
  console.log(`shot ${s.name}`);
  await page.close();
}

await browser.close();
