/* Pulls frames out of the reference video around a given timestamp.

   ffmpeg is not installed here, so the browser does the decoding: load the
   video, seek, wait for the seeked event, screenshot the element.

   Run: node scripts/grab-video-frames.mjs [seconds...] */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const SRC = "/images/video_2026-08-19_21-15-27.mp4";
const OUT = "./.shots/vid";

const times = process.argv.slice(2).map(Number);
const stamps = times.length ? times : [16.4, 16.9, 17.2, 17.5, 17.8, 18.2, 18.6];

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

await page.setContent(
  `<!doctype html><meta charset="utf-8">
   <style>html,body{margin:0;background:#000;height:100%}
          video{width:100vw;height:100vh;object-fit:contain;display:block}</style>
   <video id="v" src="${BASE}${SRC}" preload="auto" muted playsinline></video>`,
  { waitUntil: "load" }
);

await page.waitForFunction(
  () => {
    const v = document.getElementById("v");
    return v && v.readyState >= 2;
  },
  { timeout: 60_000 }
);

const meta = await page.evaluate(() => {
  const v = document.getElementById("v");
  return { duration: v.duration, w: v.videoWidth, h: v.videoHeight };
});
console.log(`video: ${meta.w}x${meta.h}, ${meta.duration.toFixed(1)}s`);

for (const t of stamps) {
  await page.evaluate(async (time) => {
    const v = document.getElementById("v");
    await new Promise((res) => {
      const done = () => { v.removeEventListener("seeked", done); res(); };
      v.addEventListener("seeked", done);
      v.currentTime = time;
    });
  }, t);
  await page.waitForTimeout(350);
  const name = `t${String(t).replace(".", "_")}.png`;
  await page.locator("#v").screenshot({ path: `${OUT}/${name}` });
  console.log(`  frame ${t}s -> ${name}`);
}

await browser.close();
