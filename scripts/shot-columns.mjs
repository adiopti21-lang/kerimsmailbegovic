/* COL + COL.READ — snimci sekcije i stranice za čitanje, desktop i telefon.
   Obična stranica → BEZ SwiftShader flagova (CLAUDE.md, dio 5). Bez WebGL-a
   zastava pokazuje poster, što je i očekivano ponašanje.

   Run: node scripts/shot-columns.mjs   → scripts/shots/col-*.png */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
const SLUG = process.env.COL_SLUG ?? "bosnjaci-i-politicka-zrelost";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];

for (const [name, vp] of [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => errors.push(`${name}: ${e}`));

  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 90_000 });
  const sec = page.locator("#kolumne");
  await sec.scrollIntoViewIfNeeded();
  // Let reveals finish and the rail grow.
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(2500);
  await sec.screenshot({ path: `${OUT}/col-${name}.png` });
  const state = await page.locator("[data-flag-state]").first().getAttribute("data-flag-state");
  const href = await page.locator("#kolumne a[href^='/kolumne/']").first().getAttribute("href");
  console.log(`${name}: section ok, flag=${state}, link=${href}`);

  await page.goto(`${BASE}/kolumne/${SLUG}`, { waitUntil: "load", timeout: 90_000 });
  await page.waitForTimeout(1500);
  const intro = await page.evaluate(() => !!document.getElementById("intro-cover") || !!document.querySelector("[data-intro-stage]"));
  const title = await page.title();
  const og = await page.evaluate(() => document.querySelector('meta[property="og:type"]')?.content);
  await page.screenshot({ path: `${OUT}/col-read-${name}.png`, fullPage: true });
  console.log(`${name}: read page title="${title}" og:type=${og} intro=${intro}`);
  await page.close();
}

if (errors.length) console.log("errors:\n  " + errors.join("\n  "));
await browser.close();
