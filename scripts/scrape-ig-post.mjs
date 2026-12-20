/* One public Instagram post → its full-size slides. One post per process, so
   a hung page cannot stall a batch (the multi-post version did, twice).

   Reads the images the post page itself renders (naturalWidth ≥ 900 — the
   "more posts" strip under a post is 480–640px), walks the carousel with the
   Next button, saves scripts/out/ig2/<code>-<n>.jpg.

   Usage: node scripts/scrape-ig-post.mjs <post-url> */

import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const url = process.argv[2];
const code = url.match(/\/(?:p|reel)\/([^/]+)/)[1];
const OUT = "scripts/out/ig2";
setTimeout(() => {
  console.log(`${code} TIMEOUT`);
  process.exit(2);
}, 75_000);

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: "commit", timeout: 40_000 });
await page.waitForTimeout(8000);

const urls = new Set();
for (let s = 0; s < 10; s++) {
  const found = await page.$$eval("img", (els) =>
    els.filter((e) => e.naturalWidth >= 900).map((e) => `${e.currentSrc}|${e.naturalWidth}x${e.naturalHeight}`),
  );
  found.forEach((u) => urls.add(u));
  const next = page.locator("button[aria-label='Next']").first();
  if (!(await next.isVisible({ timeout: 500 }).catch(() => false))) break;
  await next.click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(1200);
}

let n = 0;
for (const entry of urls) {
  const [u, size] = entry.split("|");
  const res = await ctx.request.get(u, { timeout: 20_000 }).catch(() => null);
  if (!res?.ok()) continue;
  await writeFile(`${OUT}/${code}-${n}.jpg`, await res.body());
  console.log(`${code}-${n}.jpg ${size}`);
  n++;
}
if (!n) console.log(`${code} no full-size images`);
await browser.close();
process.exit(0);
