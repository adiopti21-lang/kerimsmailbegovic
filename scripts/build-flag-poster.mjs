/* ANIM.FLAG poster — the still that shows while three.js loads, and for
   good when there is no WebGL2. Rendered by the REAL shader, not drawn
   separately, so the two can never disagree.

   WebGL → SwiftShader flags (CLAUDE.md, dio 5). Dev server must run on 3002.
   Run: node scripts/build-flag-poster.mjs   → public/images/kolumne/zastava-poster.webp
   Re-run after any change to components/flag/flagScene.ts. */

import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const T = process.env.FLAG_T ?? "2.35";
const OUT = "public/images/kolumne/zastava-poster.webp";
mkdirSync("public/images/kolumne", { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: GL });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(`${BASE}/?intro=0&flagT=${T}#kolumne`, { waitUntil: "load", timeout: 90_000 });
await page.locator("[data-flag-state]").first().scrollIntoViewIfNeeded();
await page.waitForFunction(
  () => document.querySelector("[data-flag-state]")?.getAttribute("data-flag-state") === "live",
  null,
  { timeout: 300_000 },
);
const dataUrl = await page.evaluate(() =>
  document.querySelector("canvas[data-flag-canvas]").toDataURL("image/png"),
);
await browser.close();

const png = Buffer.from(dataUrl.split(",")[1], "base64");
const meta = await sharp(png).metadata();
await sharp(png).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(OUT);
console.log(`${meta.width}×${meta.height} (channels ${meta.channels}) → ${OUT}`);
