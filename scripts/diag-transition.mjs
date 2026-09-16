/* Traces the hand-off by sampling the live animated values every frame.

   Screenshot-based diffing was useless here: a single screenshot of the WebGL
   canvas costs ~2s under SwiftShader, so the entire 1.9s arrival passed
   between two captures. Reading computed styles in-page costs nothing and
   shows exactly what each value does, frame by frame.

   Watches:
     overlay opacity  — the dissolve
     photo transform  — the pull-back out of Vijećnica
     header transform — the first hero element to arrive
     headline opacity — the text entrance

   Run: node scripts/diag-transition.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 25_000 });
await page.waitForFunction(
  () => {
    const h = document.querySelector("[data-intro-launch] span:last-child");
    return h && getComputedStyle(h).opacity === "1";
  },
  { timeout: 30_000 }
);

/* Install the recorder BEFORE launching, so nothing is missed. */
await page.evaluate(() => {
  window.__trace = [];
  const t0 = performance.now();
  const tick = () => {
    const overlay = document.querySelector("[data-intro-stage]");
    const stage = overlay?.getAttribute("data-intro-stage") ?? "site";
    const header = document.querySelector("header");
    const h1 = document.querySelector("h1");

    // The intro's photo wrapper is the div holding the frozen backdrop.
    const photo = overlay?.querySelector('[aria-hidden="true"] + div, div[style*="transform-origin"]');

    window.__trace.push({
      t: Math.round(performance.now() - t0),
      stage,
      overlayOpacity: overlay ? +getComputedStyle(overlay).opacity : null,
      photoTransform: photo ? getComputedStyle(photo).transform.slice(0, 46) : null,
      headerY: header ? getComputedStyle(header).transform.slice(0, 46) : null,
      h1Opacity: h1 ? +getComputedStyle(h1).opacity : null,
    });
    if (performance.now() - t0 < 12500) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

await page.$eval("[data-intro-launch]", (el) => el.click());
await page.waitForTimeout(13_000);

const trace = await page.evaluate(() => window.__trace);
await browser.close();

/* Print every ~90ms so the shape is readable. */
/* headerY is the giveaway for the element entrance: it sits at
   translateY(-110%) until the hand-off releases it. */
console.log("\n   t   stage     overlay  photo scale   header transform");
let last = -1000;
for (const r of trace) {
  if (r.t - last < 90) continue;
  last = r.t;
  const scale = r.photoTransform?.match(/matrix\(([\d.]+)/)?.[1] ?? "-";
  console.log(
    `${String(r.t).padStart(5)}  ${String(r.stage).padEnd(8)} ` +
      `${r.overlayOpacity === null ? "  -  " : r.overlayOpacity.toFixed(2)}     ` +
      `${String(scale).slice(0, 6).padEnd(8)} ${r.headerY ?? "-"}`
  );
}

const stages = [...new Set(trace.map((r) => r.stage))];
console.log("\nstages seen:", stages.join(" -> "));
const arrival = trace.filter((r) => r.stage === "arrival");
console.log(
  `arrival frames: ${arrival.length}` +
    (arrival.length
      ? ` (t ${arrival[0].t}..${arrival[arrival.length - 1].t}ms)`
      : "  <-- arrival never sampled")
);
