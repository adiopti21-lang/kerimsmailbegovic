/* Photographs the crest at rest, both faces, by parking the pointer on the
   left half (Stari Grad) and then the right half (Kanton Sarajevo).

   The crest never auto-advances, so it can be held indefinitely — but WebGL
   here runs on SwiftShader, so give each frame real time to render before
   the shutter.

   Run: node scripts/shot-intro-crest.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 30_000 });
await page.waitForTimeout(6000);

for (const [name, x] of [
  ["intro-front", 120],
  ["intro-back", 1280],
]) {
  await page.mouse.move(x, 450);
  // The rotation is damped toward the target, so it needs several seconds.
  await page.waitForTimeout(7000);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${name}.png`);
}

await browser.close();
