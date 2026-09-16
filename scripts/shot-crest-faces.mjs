/* Captures the crest at several pointer positions, to confirm the two faces.

   Left of screen should show Općina Stari Grad, right should show Kanton
   Sarajevo, with the turn passing through edge-on in between.

   Run: node scripts/shot-crest-faces.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "./.shots/faces";

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const W = 1280;
const H = 800;
const page = await browser.newPage({ viewport: { width: W, height: H } });

await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 20_000 });
await page.waitForFunction(
  () => {
    const h = document.querySelector("[data-intro-launch] span:last-child");
    return h && getComputedStyle(h).opacity === "1";
  },
  { timeout: 30_000 }
);
await page.waitForTimeout(900);

/* Fractions of the viewport width, left to right. */
for (const [label, fx] of [
  ["1-far-left", 0.02],
  ["2-left", 0.2],
  ["3-centre", 0.5],
  ["4-right", 0.8],
  ["5-far-right", 0.98],
]) {
  await page.mouse.move(Math.round(W * fx), Math.round(H * 0.5));
  // Rotation is eased toward the target, so let it settle before the shutter.
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/${label}.png` });
  console.log(`shot ${label} (x=${fx})`);
}

await browser.close();
