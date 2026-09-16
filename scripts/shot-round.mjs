/* One pass over everything touched in this round, desktop and phone.

   Each entry names the task it proves. WebGL runs on SwiftShader here, so the
   intro shots wait long enough for a frame to actually land.

   Run: node scripts/shot-round.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const PHONE = { width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESK = { width: 1906, height: 916 };

async function ctx(vp) {
  return browser.newPage({ viewport: { width: vp.width, height: vp.height }, ...vp });
}

/* ---- 1 · INTRO.CREST, both faces, desktop + phone ---- */
for (const [tag, vp] of [["d", DESK], ["m", PHONE]]) {
  const page = await ctx(vp);
  await page.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForSelector('[data-intro-stage="crest"]', { timeout: 30_000 });
  await page.waitForTimeout(6500);
  // Front: pointer well left. Back: well right.
  await page.mouse.move(vp.width * 0.06, vp.height / 2);
  await page.waitForTimeout(6500);
  await page.screenshot({ path: `${OUT}/r1-${tag}-crest-front.png` });
  console.log(`r1-${tag}-crest-front.png`);
  await page.mouse.move(vp.width * 0.94, vp.height / 2);
  await page.waitForTimeout(6500);
  await page.screenshot({ path: `${OUT}/r1-${tag}-crest-back.png` });
  console.log(`r1-${tag}-crest-back.png`);

  /* ---- 3 · INTRO.CHARGE — click and catch the loader mid-way ---- */
  await page.$eval("[data-intro-launch]", (el) => el.click());
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/r3-${tag}-charge.png` });
  console.log(`r3-${tag}-charge.png`);

  /* ---- 4 · INTRO.DIVE — mid-descent, where the side wedges showed ---- */
  await page.waitForSelector('[data-intro-stage="descent"]', { timeout: 15_000 });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${OUT}/r4-${tag}-dive.png` });
  console.log(`r4-${tag}-dive.png`);
  await page.close();
}

/* ---- Page, desktop: 7 · HDR.NAV scrolled ---- */
{
  const page = await ctx(DESK);
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${OUT}/r7-d-nav-top.png`, clip: { x: 0, y: 0, width: 1906, height: 160 } });
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/r7-d-nav-scrolled.png`, clip: { x: 0, y: 0, width: 1906, height: 100 } });
  console.log("r7-d-nav-top.png / r7-d-nav-scrolled.png");
  await page.close();
}

/* ---- Page, phone: 2 · QN+Mandat, 5 · HERO.BG, 6 · JRN, 8 · menu, 9 · footer ---- */
{
  const page = await ctx(PHONE);
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${OUT}/r5-m-hero.png` });
  console.log("r5-m-hero.png");

  const qn = await page.$('nav[aria-label="Brzi pregled"]');
  await qn.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  await qn.screenshot({ path: `${OUT}/r2-m-quicknav.png` });
  console.log("r2-m-quicknav.png");

  const j = await page.$("[data-journey]");
  await j.scrollIntoViewIfNeeded();
  await page.waitForTimeout(3600);
  await j.screenshot({ path: `${OUT}/r6-m-journey.png` });
  console.log("r6-m-journey.png");

  const f = await page.$("footer");
  await f.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  await f.screenshot({ path: `${OUT}/r9-m-footer.png` });
  console.log("r9-m-footer.png");

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  await page.click('button[aria-label="Otvori meni"]');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/r8-m-menu.png` });
  console.log("r8-m-menu.png");
  await page.close();
}

await browser.close();
