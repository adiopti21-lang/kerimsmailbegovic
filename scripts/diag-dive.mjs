/* Why is the dive screenshot black?

   Enters the descent and, at three points through it, dumps the state of
   every satellite frame — loaded? natural size? computed opacity and
   transform? — and takes a screenshot. Separates "the images never loaded"
   from "they loaded but something is painted over them" from "the capture
   is stale", which a single black frame cannot do.

   Run: node scripts/diag-dive.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
mkdirSync("scripts/shots", { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on("requestfailed", (r) => {
  if (/zoom\//.test(r.url())) console.log("REQUEST FAILED:", r.url(), r.failure()?.errorText);
});
page.on("response", (r) => {
  if (/zoom\//.test(r.url()) && r.status() !== 200) console.log("BAD STATUS:", r.status(), r.url());
});

await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 30_000 });
await page.waitForTimeout(5000);
await page.$eval("[data-intro-launch]", (el) => el.click());
await page.waitForSelector('[data-intro-stage="descent"]', { timeout: 15_000 });
const t0 = Date.now();

for (const at of [300, 1200, 2200]) {
  const wait = at - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  const s = await page.evaluate(() => {
    const stage = document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-stage");
    const imgs = [...document.querySelectorAll('img[src*="/zoom/"]')].map((i) => {
      const cs = getComputedStyle(i);
      const r = i.getBoundingClientRect();
      return {
        src: i.getAttribute("src").split("/").pop(),
        complete: i.complete,
        nat: `${i.naturalWidth}x${i.naturalHeight}`,
        opacity: cs.opacity,
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    });
    // Anything opaque drawn above the dive container?
    const dive = document.querySelector('img[src*="/zoom/"]')?.closest("div[aria-hidden]");
    const diveOpacity = dive ? getComputedStyle(dive).opacity : "n/a";
    return { stage, diveOpacity, imgs };
  });
  console.log(`\n@${at}ms stage=${s.stage} diveContainerOpacity=${s.diveOpacity}`);
  for (const i of s.imgs) {
    console.log(
      `  ${i.src}  complete=${i.complete}  nat=${i.nat}  opacity=${i.opacity}  box=${i.w}x${i.h}`
    );
  }
  if (!s.imgs.length) console.log("  (no zoom frames mounted)");
  await page.screenshot({ path: `scripts/shots/diag-dive-${at}.png` });
}

await browser.close();
