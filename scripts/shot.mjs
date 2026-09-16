/* Screenshot harness for design review.
   Uses the system Chrome via playwright-core, so no browser download.

   Usage: node scripts/shot.mjs [outDir] */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = process.argv[2] ?? "./.shots";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const THEMES = ["light", "dark"];
const STOPS = [0, 0.18, 0.36, 0.54, 0.72, 0.9];

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
    });

    // Seed the theme before page scripts run, so the first paint is already
    // in the theme under test and there is no flash to capture.
    await page.addInitScript((t) => {
      try {
        localStorage.setItem("theme", t);
      } catch {}
    }, theme);

    await page.goto(BASE, { waitUntil: "load", timeout: 60_000 });

    // The hero photo is ~0.6 MB; without waiting for it the first frames can
    // capture before the compositor has painted anything below the fold.
    // Deliberately NOT waitForLoadState("networkidle") — Next's dev HMR
    // connection keeps the network busy forever and it never resolves.
    // Raced against a timeout: a 404ing next/image unmounts its <img> on
    // error, so the load promise for it would otherwise never settle.
    await page.evaluate(() =>
      Promise.race([
        Promise.all(
          [...document.images]
            .filter((i) => !i.complete)
            .map((i) => new Promise((r) => (i.onload = i.onerror = r)))
        ),
        new Promise((r) => setTimeout(r, 6000)),
      ])
    );
    await page.waitForTimeout(2400);

    const height = await page.evaluate(() => document.body.scrollHeight);

    for (const [i, stop] of STOPS.entries()) {
      await page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        Math.round(height * stop)
      );
      // Two rAFs plus a settle window: lets reveal animations finish and the
      // compositor rasterise the new position before the shutter.
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r))
          )
      );
      await page.waitForTimeout(1500);
      await page.screenshot({
        path: `${OUT}/${theme}-${vp.name}-${i}-${Math.round(stop * 100)}.png`,
      });
    }

    // Chat widget open state. Non-fatal: a failure here must not lose the
    // scroll frames already captured.
    try {
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" })
      );
      await page.waitForTimeout(700);
      await page
        .locator('button[aria-controls="chat-panel"]')
        .click({ timeout: 10_000 });
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${OUT}/${theme}-${vp.name}-chat.png` });
    } catch (err) {
      console.warn(`  chat shot skipped (${theme}/${vp.name}): ${err.message.split("\n")[0]}`);
    }

    console.log(`captured ${theme}/${vp.name}`);
    await page.close();
  }
}

await browser.close();
console.log(`Screenshots written to ${OUT}`);
