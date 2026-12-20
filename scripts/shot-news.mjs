/* NEWS + HERO.QN check. Page shots only — no GL flags (see CLAUDE.md §5).

   For each width: the hero quick-nav (4 cells), the Novosti band, and proof
   that the band drifts (track x read twice, 1.5 s apart) and stops on hover.

   Usage: node scripts/shot-news.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots/news";
const VIEWS = [
  { name: "phone", width: 412, height: 915 },
  { name: "tablet780", width: 780, height: 940 },
  { name: "desktop", width: 1440, height: 900 },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];

for (const v of VIEWS) {
  const page = await browser.newPage({ viewport: { width: v.width, height: v.height } });
  page.on("pageerror", (e) => errors.push(`${v.name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${v.name} console: ${m.text()}`));
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(2500);

  const qn = page.locator('nav[aria-label="Brzi pregled"]');
  await qn.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await qn.screenshot({ path: `${OUT}/${v.name}-qn.png` });
  const cells = await qn.locator("a").evaluateAll((as) =>
    as.map((a) => {
      const r = a.getBoundingClientRect();
      return `${a.textContent?.trim().slice(0, 12)}:${Math.round(r.width)}x${Math.round(r.height)}`;
    }),
  );

  await page.evaluate(() => document.getElementById("novosti")?.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollBy(0, 260));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${v.name}-sweep.png` }); // mid entrance sweep
  await page.waitForTimeout(2200);
  const track = page.locator("#novosti [aria-roledescription] > div").first();
  const tx = () => track.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  const x1 = await tx();
  await page.waitForTimeout(1500);
  const x2 = await tx();
  await page.screenshot({ path: `${OUT}/${v.name}-news.png`, fullPage: false });

  // Hover should park it (mouse only).
  let parked = "n/a";
  if (v.name !== "phone") {
    const box = await page.locator("#novosti [aria-roledescription]").boundingBox();
    await page.mouse.move(box.x + 200, box.y + 150);
    await page.waitForTimeout(400);
    const h1 = await tx();
    await page.waitForTimeout(1000);
    const h2 = await tx();
    parked = Math.abs(h2 - h1) < 0.5 ? "yes" : `NO (${h1}→${h2})`;
    await page.mouse.move(0, 0);
  }

  // Next arrow springs one card.
  await page.click('button[aria-label="Sljedeća novost"]');
  await page.waitForTimeout(900);
  const counter = await page
    .locator('#novosti [aria-label="Izaberite novost"] button')
    .evaluateAll((bs) => `${bs.findIndex((b) => b.getAttribute("aria-current") === "true") + 1}/${bs.length}`);

  console.log(
    `${v.name}: QN ${cells.join(" | ")}\n   drift ${x1.toFixed(1)} → ${x2.toFixed(1)} (${(x2 - x1).toFixed(1)}px/1.5s) · hover parks: ${parked} · after next: ${counter}`,
  );

  // Boundary with Biografija above, for the ANIM.DIM handoff.
  await page.evaluate(() => {
    const s = document.getElementById("novosti");
    window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45);
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${v.name}-boundary.png` });
  await page.close();
}

console.log(errors.length ? `ERRORS:\n${errors.join("\n")}` : "no page errors");
await browser.close();
