/* ANIM.SKY — snimi pojas sjaja usred prelaza (animacija zamrznuta na 3.4 s od 12 s)
   za telefon i web. Run: node scripts/shot-sky-glint.mjs [outDir] */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = process.argv[2] ?? "./shots-sky";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
for (const [name, vp, mobile] of [
  ["phone", { width: 412, height: 915 }, true],
  ["desktop", { width: 1440, height: 900 }, false],
]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const r = document.querySelector(".sk-stage").getBoundingClientRect();
    window.scrollBy(0, r.top - (window.innerHeight - r.height) / 2);
  });
  await page.waitForTimeout(3500);
  // zamrzni pojas u sredinu kadra (currentTime direktno; kašnjenje se zbraja s već odbrojanim)
  await page.evaluate(() => {
    const a = document.querySelector(".sk-reflect").getAnimations({ subtree: true }).find((x) => x.animationName === "sk-glint");
    a.pause();
    a.currentTime = 3400;
  });
  await page.waitForTimeout(300);
  const r = await page.locator(".sk-stage").boundingBox();
  await page.screenshot({
    path: `${OUT}/${name}-glint.png`,
    clip: { x: 0, y: r.y + r.height * 0.45, width: vp.width, height: r.height * 0.55 + 40 },
  });
  await page.close();
}
await browser.close();
