/* Focused capture of the descent only.

   The full-sequence script drifts: each WebGL screenshot costs enough that
   fixed offsets stop matching the timeline. This waits for the descent stage
   and then samples by the stage's OWN progress, read from the page, so each
   frame is taken at a known point of the dive.

   Run: node scripts/shot-descent.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "./.shots/descent";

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
  { timeout: 25_000 }
);

await page.$eval("[data-intro-launch]", (el) => el.click());
await page.waitForSelector('[data-intro-stage="descent"]', { timeout: 15_000 });

const t0 = Date.now();
/* descent 3200 + arrival 1900. Sampled densely through the arrival, since
   that is the stretch being judged — it settles the framing, then dissolves. */
for (const at of [300, 1600, 2900, 3500, 4100, 4700, 5000]) {
  const wait = at - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  const s = await page.evaluate(
    () =>
      document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-stage") ??
      "gone"
  );
  await page.screenshot({ path: `${OUT}/d${at}-${s}.png` });
  console.log(`d${at} -> ${s}`);
  if (s === "gone") break;
}

await browser.close();
