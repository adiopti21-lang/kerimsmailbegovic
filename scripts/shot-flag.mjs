/* ANIM.FLAG — snimci zastave iz pravog shadera, u nekoliko trenutaka.
   WebGL → MORA sa SwiftShader flagovima (CLAUDE.md, dio 5).

   Run: node scripts/shot-flag.mjs            → scripts/shots/flag-t*.png
        SHOT_T="1,2.35,4" node scripts/shot-flag.mjs
        SHOT_W=420 node scripts/shot-flag.mjs   (telefon) */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const TIMES = (process.env.SHOT_T ?? "0.8,2.35,4.1,6.3").split(",").map(Number);
const W = Number(process.env.SHOT_W ?? 1440);
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: GL });
const page = await browser.newPage({
  viewport: { width: W, height: W < 600 ? 860 : 900 },
  // SwiftShader renders on the CPU: 2× DPR takes minutes per frame.
  deviceScaleFactor: Number(process.env.SHOT_DPR ?? 1),
});
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`);
});

for (const t of TIMES) {
  await page.goto(`${BASE}/?intro=0&flagT=${t}#kolumne`, { waitUntil: "load", timeout: 90_000 });
  const box = page.locator("[data-flag-state]").first();
  await box.scrollIntoViewIfNeeded();
  await page
    .waitForFunction(() => document.querySelector("[data-flag-state]")?.getAttribute("data-flag-state") !== "loading", null, { timeout: 60_000 })
    .catch(() => {});
  await page.waitForTimeout(900);
  const state = await box.getAttribute("data-flag-state");
  await box.screenshot({ path: `${OUT}/flag-w${W}-t${t}.png` });
  console.log(`t=${t}  state=${state}  → ${OUT}/flag-w${W}-t${t}.png`);
}

if (errors.length) console.log("console:\n  " + [...new Set(errors)].join("\n  "));
await browser.close();
