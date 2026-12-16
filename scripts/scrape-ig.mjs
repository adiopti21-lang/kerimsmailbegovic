/* Reads the public Instagram profile in the system Chrome (no login, no
   header tricks) and dumps the post links + image alt text + image URLs the
   page itself renders. Output: scripts/out/ig-posts.json + a screenshot.

   Usage: node scripts/scrape-ig.mjs [handle] */

import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const HANDLE = process.argv[2] ?? "smailbegovic.kerim";
const OUT = "scripts/out";

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1600 }, locale: "bs-BA" });

const responses = [];
page.on("response", async (r) => {
  const u = r.url();
  if (/graphql|api\/v1\/(feed|users)/.test(u)) {
    try {
      const t = await r.text();
      responses.push({ url: u, body: t.slice(0, 2_000_000) });
    } catch {}
  }
});

await page.goto(`https://www.instagram.com/${HANDLE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForTimeout(8000);
await page.screenshot({ path: `${OUT}/ig-profile.png` });

const posts = await page.$$eval("a[href*='/p/'], a[href*='/reel/']", (as) =>
  as.map((a) => {
    const img = a.querySelector("img");
    return { href: a.href, alt: img?.alt ?? "", src: img?.src ?? "" };
  }),
);

await writeFile(`${OUT}/ig-posts.json`, JSON.stringify({ posts, title: await page.title() }, null, 2));
await writeFile(`${OUT}/ig-responses.json`, JSON.stringify(responses, null, 2));
console.log(`title: ${await page.title()}`);
console.log(`posts: ${posts.length}, api responses: ${responses.length}`);
for (const p of posts.slice(0, 12)) console.log(p.href, "|", p.alt.slice(0, 160));
await browser.close();
