/* Close-up of the hero identity strip, plus the exact gap between the eyebrow
   text and the strip's bottom rule — so the offset can be judged in real
   pixels/centimetres rather than by eye.

   Run: node scripts/shot-strip.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

await mkdir("./.shots", { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});

await page.goto(BASE, { waitUntil: "load", timeout: 60_000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(2500);

const metrics = await page.evaluate(() => {
  // The strip is the bordered row directly under the header.
  const strip = document.querySelector("section .shell.flex.flex-wrap");
  const band = strip.parentElement; // carries the bottom border
  const eyebrow = strip.querySelector("span.font-eyebrow");
  const s = strip.getBoundingClientRect();
  const b = band.getBoundingClientRect();
  const e = eyebrow.getBoundingClientRect();
  const PX_PER_CM = 96 / 2.54;
  const gap = b.bottom - e.bottom;
  return {
    bandHeight: Math.round(b.height),
    stripHeight: Math.round(s.height),
    eyebrowBottom: Math.round(e.bottom),
    ruleY: Math.round(b.bottom),
    gapPx: Math.round(gap),
    gapCm: +(gap / PX_PER_CM).toFixed(2),
  };
});

console.log(JSON.stringify(metrics, null, 1));

await page.screenshot({
  path: "./.shots/strip.png",
  clip: { x: 100, y: 60, width: 900, height: 110 },
});
console.log("wrote .shots/strip.png");
await browser.close();
