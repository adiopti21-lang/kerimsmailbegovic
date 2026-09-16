/* The intro's guard rails. These matter more than the animation itself: a
   cinematic that replays on every visit would actively damage a civic site.

   Asserts:
     - plays on a fresh session
     - does NOT replay in the same session
     - skipped entirely under prefers-reduced-motion
     - ?intro=0 suppresses, ?intro=1 forces
     - the Preskoči button ends it immediately
     - the site is scrollable once it is gone

   Run: node scripts/test-intro-gate.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

let pass = 0;
let fail = 0;
const check = (label, cond, detail = "") => {
  if (cond) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; console.log(`  FAIL  ${label} ${detail}`); }
};

const browser = await chromium.launch({ executablePath: CHROME, args: GL });

async function introPresent(page, url, waitMs = 3500) {
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(waitMs);
  return page.evaluate(() => !!document.querySelector("[data-intro-stage]"));
}

/* 1 — fresh session plays, same session does not */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  check("fresh session: intro plays", await introPresent(page, BASE));

  // End it, which is what writes the session flag.
  await page.$eval("[data-intro-stage] button:last-of-type", (el) => el.click());
  await page.waitForTimeout(600);
  check(
    "skip button: intro ends",
    await page.evaluate(() => !document.querySelector("[data-intro-stage]"))
  );
  check(
    "after skip: page scrolls",
    await page.evaluate(() => getComputedStyle(document.body).overflow !== "hidden")
  );

  check("same session: does NOT replay", !(await introPresent(page, BASE, 2500)));
  await ctx.close();
}

/* 2 — reduced motion never sees it */
{
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  check("prefers-reduced-motion: skipped", !(await introPresent(page, BASE, 2500)));
  await ctx.close();
}

/* 3 — explicit overrides */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  check("?intro=0 suppresses", !(await introPresent(page, `${BASE}/?intro=0`, 2500)));
  check("?intro=1 forces", await introPresent(page, `${BASE}/?intro=1`));
  await ctx.close();
}

/* 4 — mobile still gets it, in light mode */
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  check("mobile: intro plays", await introPresent(page, BASE));
  await ctx.close();
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
