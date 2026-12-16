/* Opens each post found by scrape-ig.mjs and reads what the public post page
   publishes about itself: og:title / og:description (caption), og:image, and
   the date. Downloads og:image into scripts/out/ig/<code>.jpg so the site
   never hotlinks Instagram's expiring CDN URLs.

   Usage: node scripts/scrape-ig-posts.mjs */

import { chromium } from "playwright-core";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT = "scripts/out";
const { posts } = JSON.parse(await readFile(`${OUT}/ig-posts.json`, "utf8"));

await mkdir(`${OUT}/ig`, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: "bs-BA" });
const page = await ctx.newPage();

const result = [];
for (const p of posts) {
  const code = p.href.match(/\/(?:p|reel)\/([^/]+)/)[1];
  try {
    await page.goto(p.href, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.waitForTimeout(2500);
    const meta = await page.evaluate(() => {
      const m = (k) =>
        document.querySelector(`meta[property='${k}']`)?.content ??
        document.querySelector(`meta[name='${k}']`)?.content ?? "";
      return {
        ogTitle: m("og:title"),
        ogDesc: m("og:description"),
        ogImage: m("og:image"),
        time: document.querySelector("time")?.getAttribute("datetime") ?? "",
      };
    });
    let saved = "";
    if (meta.ogImage) {
      const res = await ctx.request.get(meta.ogImage);
      if (res.ok()) {
        saved = `${OUT}/ig/${code}.jpg`;
        await writeFile(saved, await res.body());
      }
    }
    result.push({ code, href: p.href, ...meta, saved });
    console.log(`\n## ${code} ${meta.time}\n${meta.ogTitle}\n${meta.ogDesc}`);
  } catch (e) {
    console.log(`\n## ${code} FAILED ${e.message}`);
    result.push({ code, href: p.href, error: e.message });
  }
}

await writeFile(`${OUT}/ig-full.json`, JSON.stringify(result, null, 2));
await browser.close();
