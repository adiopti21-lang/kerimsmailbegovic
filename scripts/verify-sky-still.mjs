/* ANIM.SKY — provjera "smirenja" siluete.

   Za telefon i web: skrola do siluete, mjeri stanje dok se skrola
   (`data-moving`) i poslije `scrollend`, i slika refleksiju u oba stanja.
   Mjeri i da se SVG siluete NE pomjera (bounding box isti u oba stanja).

   Run: node scripts/verify-sky-still.mjs [outDir] */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = process.argv[2] ?? "./shots-sky";
mkdirSync(OUT, { recursive: true });

const CASES = [
  { name: "phone", viewport: { width: 412, height: 915 }, mobile: true },
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false },
];

const browser = await chromium.launch({ executablePath: CHROME });
let failed = false;

for (const c of CASES) {
  const page = await browser.newPage({
    viewport: c.viewport,
    deviceScaleFactor: 2,
    isMobile: c.mobile,
    hasTouch: c.mobile,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(2500);

  const stage = page.locator(".sk-stage");
  await stage.scrollIntoViewIfNeeded();
  // centriraj siluetu + refleksiju u prozoru, pa pusti da se scena smiri
  await page.evaluate(() => {
    const r = document.querySelector(".sk-stage").getBoundingClientRect();
    window.scrollBy(0, r.top - (window.innerHeight - r.height) / 2);
  });
  await page.waitForTimeout(3500);

  const probe = () =>
    page.evaluate(() => {
      const s = document.querySelector(".sk-stage");
      const rf = document.querySelector(".sk-reflect");
      const svg = document.querySelector(".sk-canvas > .sk-svg");
      const b = svg.getBoundingClientRect();
      return {
        moving: s.hasAttribute("data-moving"),
        reflectOpacity: +getComputedStyle(rf).opacity,
        glintOpacity: +getComputedStyle(rf, "::after").opacity,
        svgBox: [b.left, b.width, b.height].map((n) => Math.round(n * 10) / 10),
      };
    });

  const clip = async (file) => {
    const r = await stage.boundingBox();
    await page.screenshot({
      path: `${OUT}/${c.name}-${file}.png`,
      clip: { x: 0, y: r.y, width: c.viewport.width, height: r.height + 40 },
    });
  };

  const still = await probe();
  await clip("still");

  // skrol u toku: nekoliko kotačića, bez čekanja da stane
  await page.mouse.move(c.viewport.width / 2, c.viewport.height / 2);
  await page.mouse.wheel(0, 40);
  await page.waitForTimeout(60);
  await page.mouse.wheel(0, -40);
  await page.waitForTimeout(500);
  const scrolling = await probe();

  await page.waitForTimeout(3500);
  const settled = await probe();
  await clip("settled");

  console.log(`\n== ${c.name} ==`);
  console.log("still   ", JSON.stringify(still));
  console.log("scroll  ", JSON.stringify(scrolling));
  console.log("settled ", JSON.stringify(settled));

  const sameBox =
    still.svgBox.join() === settled.svgBox.join() &&
    still.svgBox.join() === scrolling.svgBox.join();
  const ok =
    errors.length === 0 &&
    sameBox &&
    !still.moving &&
    !settled.moving &&
    settled.reflectOpacity > 0.55 &&
    settled.glintOpacity > 0.2;
  console.log(ok ? "OK" : "FAIL", sameBox ? "(svg se ne pomjera)" : "(SVG SE POMJERIO)");
  if (errors.length) console.log("pageerror:", errors);
  if (!ok) failed = true;
  await page.close();
}

await browser.close();
process.exit(failed ? 1 : 0);
