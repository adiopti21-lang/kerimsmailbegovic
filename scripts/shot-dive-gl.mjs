/* INTRO.DIVE (WebGL) — frames through the fall, phone + desktop.

   Plays the real intro (?intro=1), clicks the crest, then screenshots the
   descent at fixed points and tiles them into one contact sheet per device.
   Also counts how many frames came out with a dark block (the bug this
   rewrite fixes): any 1/16 tile of the screen whose mean luminance drops
   below 22 during the descent is reported.

   GPU: tries the real GPU (ANGLE d3d11) first; set SHOT_GL=swiftshader to
   force software.

   Run: node scripts/shot-dive-gl.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const GL =
  process.env.SHOT_GL === "swiftshader"
    ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];

const DEVICES = [
  { name: "phone", viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: "desktop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];

const POINTS = [80, 400, 800, 1200, 1500, 1800, 2000, 2200, 2350, 2500, 2650, 2800, 2950, 3100, 5200];

const browser = await chromium.launch({ executablePath: CHROME, args: GL });

for (const dev of DEVICES.filter((d) => !process.env.SHOT_DEV || d.name === process.env.SHOT_DEV)) {
  const ctx = await browser.newContext({
    viewport: dev.viewport,
    deviceScaleFactor: dev.deviceScaleFactor,
    isMobile: dev.isMobile,
    hasTouch: dev.hasTouch,
  });
  const page = await ctx.newPage();
  await page.clock.install();
  page.on("console", (m) => {
    if (/SatelliteDive|error/i.test(m.text())) console.log(`[${dev.name}] console:`, m.text());
  });
  page.on("pageerror", (e) => console.log(`[${dev.name}] pageerror:`, e.message));

  await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 90_000 });
  await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 60_000 });
  await page.waitForTimeout(4000);
  /* Freeze time on the crest, click, then step the clock exactly: through
     charging + bang (1800 + 500 ms) to the start of the descent, and from
     there to each sample point — independent of how slow capture is. */
  const now0 = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now0 + 60_000);
  await page.$eval("[data-intro-launch]", (el) => el.click());
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(100);
    const st = await page.$eval("[data-intro-stage]", (el) => el.getAttribute("data-intro-stage"));
    if (st === "descent") break;
  }
  await page.waitForSelector('[data-intro-stage="descent"]', { timeout: 5_000 });
  let at0 = 0;

  const files = [];
  let darkFrames = 0;
  for (const at of POINTS) {
    await page.clock.runFor(at - at0);
    at0 = at;
    await page.waitForTimeout(250);
    const real = at;
    const stage = await page.$eval("[data-intro-stage]", (el) => el.getAttribute("data-intro-stage"));
    const file = `${OUT}/dive-${dev.name}-${String(at).padStart(4, "0")}.png`;
    const buf = await page.screenshot({ path: file, scale: "css" });
    files.push(file);

    if (stage === "descent") {
      const { data, info } = await sharp(buf).resize(64, 64, { fit: "fill" }).greyscale().raw().toBuffer({ resolveWithObject: true });
      const ch = info.channels;
      let worst = 255;
      for (let ty = 0; ty < 4; ty++)
        for (let tx = 0; tx < 4; tx++) {
          let sum = 0;
          for (let y = ty * 16; y < ty * 16 + 16; y++)
            for (let x = tx * 16; x < tx * 16 + 16; x++) sum += data[(y * 64 + x) * ch];
          worst = Math.min(worst, sum / 256);
        }
      const dark = at >= 1800 && worst < 22; // before ~1.8 s the frame is space — dark on purpose
      if (dark) darkFrames++;
      console.log(`[${dev.name}] @${at} (real ${real}) stage=${stage} darkest-tile=${worst.toFixed(0)}${dark ? "  <-- DARK" : ""}`);
    } else {
      console.log(`[${dev.name}] @${at} (real ${real}) stage=${stage}`);
    }
  }
  console.log(`[${dev.name}] dark descent frames: ${darkFrames}`);

  /* Contact sheet. */
  const tw = dev.name === "phone" ? 180 : 360;
  const tiles = await Promise.all(
    files.map((f) => sharp(f).resize({ width: tw }).png().toBuffer({ resolveWithObject: true })),
  );
  const th = tiles[0].info.height;
  const cols = 7;
  const rows = Math.ceil(tiles.length / cols);
  await sharp({ create: { width: cols * tw, height: rows * th, channels: 3, background: "#000" } })
    .composite(tiles.map((t, i) => ({ input: t.data, left: (i % cols) * tw, top: Math.floor(i / cols) * th })))
    .png()
    .toFile(`${OUT}/dive-${dev.name}-sheet.png`);
  console.log(`[${dev.name}] sheet: ${OUT}/dive-${dev.name}-sheet.png`);
  await ctx.close();
}

await browser.close();
