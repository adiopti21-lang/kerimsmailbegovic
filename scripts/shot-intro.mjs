/* Walks the intro sequence and captures each beat.

   Syncs to `data-intro-stage` rather than wall-clock offsets. The crest's idle
   timer starts at component mount, so a script that waits N ms after `load`
   and then clicks can arrive after the whole sequence has already run — which
   is exactly what happened on the first pass.

   Run: node scripts/shot-intro.mjs [outDir]
*/

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = process.argv[2] ?? "./.shots/intro";

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 200)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160));
});

const stage = () =>
  page.evaluate(
    () => document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-stage") ?? "gone"
  );

await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });

/* Wait for the crest to be READY, not merely mounted. The stage attribute
   appears the instant the component mounts, but three.js and the texture are
   a dynamic import — capturing on the attribute alone photographed an empty
   canvas. The hint fading in is the ready signal. */
await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 20_000 });
await page.waitForFunction(
  () => {
    const hint = document.querySelector("[data-intro-launch] span:last-child");
    return hint && getComputedStyle(hint).opacity === "1";
  },
  { timeout: 25_000 }
);
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/1-crest.png` });
console.log("shot 1-crest       stage=" + (await stage()));

await page.mouse.move(1010, 330);
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/2-crest-tilt.png` });
console.log("shot 2-crest-tilt  stage=" + (await stage()));

/* Dispatch the click directly. A coordinate click fell through to the WebGL
   canvas, and page.click()'s actionability wait cost ~2s against a pulsing
   overlay — long enough that the first sampled beat had already passed. */
await page.$eval("[data-intro-launch]", (el) => el.click());

/* Sample each stage as it arrives. Charging is sampled twice so the loader
   ring can be checked at both a low and a high value. */
/* Sample on a fixed cadence from the click and label each frame with whatever
   stage it actually caught. Chasing individual stages was fragile; a dense
   even sweep across the ~6.3s post-click budget always lands on all of them. */
const start = Date.now();
const offsets = [200, 900, 1600, 2000, 2500, 3200, 4000, 4800, 5500, 6100];

for (let i = 0; i < offsets.length; i++) {
  const target = offsets[i];
  const wait = target - (Date.now() - start);
  if (wait > 0) await page.waitForTimeout(wait);
  const s = await stage();
  const name = `${String(i + 3).padStart(2, "0")}-t${target}-${s}`;
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`shot ${name}`);
  if (s === "gone") break;
}

await page.waitForFunction(() => !document.querySelector("[data-intro-stage]"), {
  timeout: 12_000,
});
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/10-site.png` });
console.log("shot 10-site       overlay removed");

console.log("\nerrors:", errors.length ? [...new Set(errors)].slice(0, 5) : "none");
await browser.close();
