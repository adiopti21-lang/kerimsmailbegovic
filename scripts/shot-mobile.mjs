/* Phone-sized captures of the two areas being adjusted, plus the journey on
   desktop so a mobile fix can be checked for not having moved the web view.

   The journey runs on a 1s tick, so it is photographed part-way through a
   cycle — a shot taken at rest would show either nothing filled or everything
   filled, and prove neither.

   Run: node scripts/shot-mobile.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });

async function shot(name, width, height, selector, settle) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: width < 600,
    hasTouch: width < 600,
  });
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(2500);

  const el = await page.$(selector);
  if (!el) {
    console.log(`${name}: ${selector} not found`);
    await page.close();
    return;
  }
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(settle);
  await el.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${name}.png`);
  await page.close();
}

// Quick-nav: no animation to wait for beyond its entrance.
await shot("m-quicknav", 412, 915, 'nav[aria-label="Brzi pregled"]', 1500);
// Journey: ~4 ticks in, so some stations are full and one segment is running.
await shot("m-journey", 412, 915, "[data-journey]", 4200);
await shot("d-journey", 1906, 916, "[data-journey]", 4200);

await browser.close();
