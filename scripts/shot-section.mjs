/* Screenshot one section by id, in both themes.

   More reliable than the scroll-fraction harness for checking a single band:
   scrollIntoView + an element screenshot avoids the blank-frame compositor
   flakiness that jump-scrolling can hit.

   Run: node scripts/shot-section.mjs <section-id> */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const ID = process.argv[2] ?? "kontakt";

await mkdir("./.shots", { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });

for (const theme of ["light", "dark"]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await page.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);

  // ?intro=0 — section shots are of the site, never the intro.
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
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
  await page.waitForTimeout(1800);

  const el = await page.$(`#${ID}`);
  if (!el) throw new Error(`no #${ID} on the page`);
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1600);
  await el.screenshot({ path: `./.shots/section-${ID}-${theme}.png` });
  console.log(`shot #${ID} (${theme})`);
  await page.close();
}

await browser.close();
