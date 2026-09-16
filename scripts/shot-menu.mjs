/* Phone menu only. Opens it via a DOM click — Playwright's own click refused
   the hamburger as "outside the viewport" because the fixed header enters
   with a translateY that its hit-test does not wait out.

   Run: node scripts/shot-menu.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
mkdirSync("scripts/shots", { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(4500);
await page.$eval('button[aria-label="Otvori meni"]', (el) => el.click());
await page.waitForTimeout(2600);
await page.screenshot({ path: "scripts/shots/r8-m-menu.png" });
console.log("r8-m-menu.png");
await browser.close();
