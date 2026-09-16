/* Captures the hand-off: the last of the intro's dissolve and the hero
   elements arriving over it.

   The frame must not change here — only the elements should move. Sampling
   continues past the overlay's removal so the whole arrival is visible.

   Run: node scripts/shot-handoff.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "./.shots/handoff";

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 20_000 });
await page.waitForFunction(
  () => {
    const h = document.querySelector("[data-intro-launch] span:last-child");
    return h && getComputedStyle(h).opacity === "1";
  },
  { timeout: 30_000 }
);

await page.$eval("[data-intro-launch]", (el) => el.click());
await page.waitForSelector('[data-intro-stage="arrival"]', { timeout: 20_000 });

const t0 = Date.now();
for (const at of [0, 500, 900, 1200, 1600, 2100, 2700, 3400]) {
  const wait = at - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  const s = await page.evaluate(
    () =>
      document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-stage") ??
      "site"
  );
  await page.screenshot({ path: `${OUT}/h${String(at).padStart(4, "0")}-${s}.png` });
  console.log(`h${at} -> ${s}`);
}

await browser.close();
