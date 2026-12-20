/* Dijagnostika pojasa sjaja: computed stil ::after + gdje je pojas u odnosu na refleksiju.
   Run: node scripts/diag-glint.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(2000);
await page.evaluate(() => {
  const r = document.querySelector(".sk-stage").getBoundingClientRect();
  window.scrollBy(0, r.top - (window.innerHeight - r.height) / 2);
});
await page.waitForTimeout(3500);

for (const t of [0, 2000, 4000, 6000]) {
  const out = await page.evaluate(() => {
    const rf = document.querySelector(".sk-reflect");
    const cs = getComputedStyle(rf, "::after");
    const a = rf.getAnimations({ subtree: true }).find((x) => x.animationName === "sk-glint");
    return {
      content: cs.content,
      width: cs.width,
      height: cs.height,
      opacity: cs.opacity,
      transform: cs.transform,
      bg: cs.backgroundImage.slice(0, 90),
      anim: a ? `${a.animationName} t=${Math.round(a.currentTime)}ms ${a.playState}` : "NO ANIMATION",
      reflectW: rf.getBoundingClientRect().width,
    };
  });
  console.log(JSON.stringify(out));
  await page.waitForTimeout(2000);
}
await browser.close();
