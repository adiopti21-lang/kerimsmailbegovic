/* Second pass. Two browsers on purpose:

   · PAGE shots use plain headless Chrome. Under the SwiftShader flags,
     GPU-composited layers (anything with transform / will-change) simply do
     not paint in a mobile-emulated page — the first pass came back with the
     backdrop visible and every Motion element missing, and diag-phone.mjs
     proved the DOM was fine. The dive is pure DOM too, so it goes here.

   · INTRO crest/loader shots need WebGL, so they keep the flags.

   Run: node scripts/shot-round2.mjs */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = "scripts/shots";
mkdirSync(OUT, { recursive: true });

const PHONE = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESK = { viewport: { width: 1906, height: 916 } };

/* ---------- plain browser: page + dive ---------- */
{
  const b = await chromium.launch({ executablePath: CHROME });

  // Phone page
  const p = await b.newPage(PHONE);
  await p.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await p.waitForTimeout(4500);
  await p.screenshot({ path: `${OUT}/s5-m-hero.png` });
  console.log("s5-m-hero.png");

  const rects = await p.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), w: Math.round(b.width), display: getComputedStyle(el).display }; };
    return {
      theme: r(q("header button[title]")),
      burger: r(q('header button[aria-label="Otvori meni"], header button[aria-label="Zatvori meni"]')),
      eyebrow: r([...document.querySelectorAll("span")].find((s) => /^Op[ćc]ina Stari Grad/.test(s.textContent ?? ""))),
    };
  });
  console.log("header buttons:", JSON.stringify(rects));

  const qn = await p.$('nav[aria-label="Brzi pregled"]');
  await qn.scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  await qn.screenshot({ path: `${OUT}/s2-m-quicknav.png` });
  console.log("s2-m-quicknav.png");

  const j = await p.$("[data-journey]");
  await j.scrollIntoViewIfNeeded();
  await p.waitForTimeout(3600);
  await j.screenshot({ path: `${OUT}/s6-m-journey.png` });
  console.log("s6-m-journey.png");

  const f = await p.$("footer");
  await f.scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  await f.screenshot({ path: `${OUT}/s9-m-footer.png` });
  console.log("s9-m-footer.png");
  await p.close();

  // Dive, desktop and phone, mid-descent
  for (const [tag, vp] of [["d", DESK], ["m", PHONE]]) {
    const pg = await b.newPage(vp);
    await pg.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
    await pg.waitForSelector("[data-intro-launch]", { timeout: 30_000 });
    await pg.waitForTimeout(3000);
    await pg.$eval("[data-intro-launch]", (el) => el.click());
    await pg.waitForSelector('[data-intro-stage="descent"]', { timeout: 15_000 });
    await pg.waitForTimeout(1300);
    await pg.screenshot({ path: `${OUT}/s4-${tag}-dive.png` });
    console.log(`s4-${tag}-dive.png`);
    await pg.close();
  }
  await b.close();
}

/* ---------- GL browser: crest + loader on phone ---------- */
{
  const b = await chromium.launch({
    executablePath: CHROME,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const pg = await b.newPage(PHONE);
  await pg.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
  await pg.waitForSelector('[data-intro-stage="crest"]', { timeout: 30_000 });
  await pg.waitForTimeout(7000);
  await pg.screenshot({ path: `${OUT}/s1-m-crest.png` });
  console.log("s1-m-crest.png");
  await pg.$eval("[data-intro-launch]", (el) => el.click());
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: `${OUT}/s3-m-charge.png` });
  console.log("s3-m-charge.png");
  await pg.close();

  const d = await b.newPage(DESK);
  await d.goto(`${BASE}/?intro=1`, { waitUntil: "load", timeout: 60_000 });
  await d.waitForSelector('[data-intro-stage="crest"]', { timeout: 30_000 });
  await d.waitForTimeout(6000);
  await d.$eval("[data-intro-launch]", (el) => el.click());
  await d.waitForTimeout(900);
  await d.screenshot({ path: `${OUT}/s3-d-charge.png` });
  console.log("s3-d-charge.png");
  await b.close();
}
