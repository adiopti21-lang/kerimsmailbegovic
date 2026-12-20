/* Every news card in the middle of the wheel, one shot each — to check the
   portrait crop (`focus`) keeps the person in frame. Desktop, no GL flags. */
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots/news";
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(2000);
await page.evaluate(() => document.getElementById("novosti")?.scrollIntoView({ block: "start" }));
await page.waitForTimeout(500);
await page.evaluate(() => window.scrollBy(0, 260));
await page.waitForTimeout(3500);
const ticks = page.locator('#novosti [aria-label="Izaberite novost"] button');
const n = await ticks.count();
const tiles = [];
for (let i = 0; i < n; i++) {
  await ticks.nth(i).click();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(1500);
  const buf = await page.screenshot({ clip: { x: 520, y: 130, width: 400, height: 510 } });
  tiles.push({ input: await sharp(buf).resize(300).toBuffer(), left: (i % 5) * 300, top: Math.floor(i / 5) * 383 });
}
await sharp({ create: { width: 1500, height: 383 * Math.ceil(n / 5), channels: 3, background: "#000" } })
  .composite(tiles).jpeg({ quality: 85 }).toFile(`${OUT}/cards.jpg`);
console.log(`${n} cards → ${OUT}/cards.jpg`);
await browser.close();
