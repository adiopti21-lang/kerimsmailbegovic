/* Piksel-razlika refleksije sa sjajem i bez njega (telefon, pojas u sredini kadra).
   Run: node scripts/diag-glint-pixels.mjs */

import { chromium } from "playwright-core";
import sharp from "sharp";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(2000);
await page.evaluate(() => {
  const r = document.querySelector(".sk-stage").getBoundingClientRect();
  window.scrollBy(0, r.top - (window.innerHeight - r.height) / 2);
});
await page.waitForTimeout(3500);
// zamrzni pojas u sredinu kadra: currentTime direktno, ne preko kašnjenja
await page.evaluate(() => {
  const a = document.querySelector(".sk-reflect").getAnimations({ subtree: true }).find((x) => x.animationName === "sk-glint");
  a.pause();
  a.currentTime = 3400;
});
await page.waitForTimeout(300);

const rect = await page.evaluate(() => {
  const b = document.querySelector(".sk-reflect").getBoundingClientRect();
  const a = getComputedStyle(document.querySelector(".sk-reflect"), "::after");
  return { x: Math.max(0, b.left), y: b.top, w: Math.min(412, b.width), h: b.height, tf: a.transform, op: a.opacity, moving: document.querySelector(".sk-stage").hasAttribute("data-moving") };
});
console.log("state", JSON.stringify(rect));
const clip = { x: rect.x, y: rect.y, width: rect.w, height: rect.h };

const withGlint = await page.screenshot({ clip });
await page.addStyleTag({ content: ".sk-reflect::after{display:none!important}" });
await page.waitForTimeout(300);
const without = await page.screenshot({ clip });

const a = await sharp(withGlint).raw().toBuffer({ resolveWithObject: true });
const b = await sharp(without).raw().toBuffer({ resolveWithObject: true });
const ch = a.info.channels;
let diff = 0, maxD = 0, sumD = 0;
for (let i = 0; i < a.data.length; i += ch) {
  const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
  if (d > 0) { diff++; sumD += d; if (d > maxD) maxD = d; }
}
const total = a.data.length / ch;
console.log(`pikseli koji se razlikuju: ${diff}/${total} (${((diff / total) * 100).toFixed(1)}%), max RGB razlika ${maxD}, prosjek ${diff ? (sumD / diff).toFixed(1) : 0}`);
await browser.close();
