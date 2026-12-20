/* Hero balance: how much of the first screen the hero takes, where the next
   section starts, and a screenshot of the first viewport at each size.
   Run (dev on 3002): node scripts/measure-hero-balance.mjs */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
for (const [name, w, h] of [["desktop", 1440, 900], ["laptop", 1280, 720], ["tablet", 820, 1180], ["phone", 412, 915], ["phone-small", 360, 640]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 600, hasTouch: w < 600 });
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(6500);
  const m = await page.evaluate(() => {
    const hero = document.querySelector("main section, section");
    const r = hero.getBoundingClientRect();
    const next = hero.nextElementSibling?.getBoundingClientRect();
    const h1 = hero.querySelector("h1").getBoundingClientRect();
    const por = hero.querySelector("img[alt*='Kerim']")?.getBoundingClientRect();
    return { heroH: Math.round(r.height), nextTop: next ? Math.round(next.top) : null, h1: [Math.round(h1.top), Math.round(h1.bottom)], por: por ? [Math.round(por.top), Math.round(por.bottom)] : null, qn: !!document.querySelector('nav[aria-label="Brzi pregled"]'), overflowX: document.documentElement.scrollWidth > innerWidth };
  });
  console.log(name, `${w}x${h}`, JSON.stringify(m), `hero=${Math.round(m.heroH / h * 100)}% of viewport`);
  await page.screenshot({ path: `${OUT}/hero-${name}.png` });
  await page.close();
}
await browser.close();
