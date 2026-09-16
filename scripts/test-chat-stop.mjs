/* Verifies the chat launcher parks at the footer divider instead of riding
   over the copyright row.

   Checks three states:
     mid-page  -> launcher floats at its normal offset
     at bottom -> launcher's bottom edge sits at/above the #chat-stop line
     never     -> launcher overlaps the copyright text

   Run: node scripts/test-chat-stop.mjs */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

await mkdir("./.shots", { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });

let pass = 0;
let fail = 0;
const check = (label, cond, detail = "") => {
  if (cond) {
    pass++;
    console.log(`  PASS  ${label}`);
  } else {
    fail++;
    console.log(`  FAIL  ${label} ${detail}`);
  }
};

for (const vp of [
  { name: "desktop", width: 1920, height: 1080 },
  { name: "mobile", width: 390, height: 844 },
]) {
  console.log(`\n${vp.name} ${vp.width}x${vp.height}`);
  const page = await browser.newPage({ viewport: vp });
  await page.goto(BASE, { waitUntil: "load", timeout: 60_000 });
  await page.evaluate(() =>
    Promise.race([
      Promise.all(
        [...document.images]
          .filter((i) => !i.complete)
          .map((i) => new Promise((r) => (i.onload = i.onerror = r)))
      ),
      new Promise((r) => setTimeout(r, 6000)),
    ])
  );
  await page.waitForTimeout(2200);

  const read = () =>
    page.evaluate(() => {
      const btn = document.querySelector('button[aria-controls="chat-panel"]');
      const stop = document.getElementById("chat-stop");
      const b = btn.getBoundingClientRect();
      const s = stop.getBoundingClientRect();
      return {
        btnBottom: Math.round(b.bottom),
        btnTop: Math.round(b.top),
        stopTop: Math.round(s.top),
        viewportH: window.innerHeight,
        lift: getComputedStyle(btn).getPropertyValue("--chat-lift").trim(),
      };
    });

  // On load: should rest above the hero's quick-nav, not on top of it.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(900);
  const top = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-controls="chat-panel"]');
    const nav = document.querySelector('nav[aria-label="Brzi pregled"]');
    const b = btn.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    return {
      btnBottom: Math.round(b.bottom),
      navTop: Math.round(n.top),
      lift: getComputedStyle(btn).getPropertyValue("--chat-lift").trim(),
    };
  });
  check("on load: lift applied", parseInt(top.lift) > 0, `lift=${top.lift}`);
  check(
    "on load: launcher clears the quick-nav",
    top.btnBottom <= top.navTop + 2,
    `btnBottom=${top.btnBottom} navTop=${top.navTop}`
  );

  /* Walk down through the hero. The launcher must never climb the screen —
     the earlier bug tracked the hero marker as it rose, so the button drifted
     upward and then snapped back. Lift must be released once and stay
     released, never increasing. */
  let prevLift = null;
  let climbed = false;
  for (let y = 0; y <= 1200; y += 100) {
    await page.evaluate((t) => window.scrollTo({ top: t, behavior: "instant" }), y);
    await page.waitForTimeout(260);
    const l = await page.evaluate(() => {
      const btn = document.querySelector('button[aria-controls="chat-panel"]');
      return parseInt(getComputedStyle(btn).getPropertyValue("--chat-lift")) || 0;
    });
    if (prevLift !== null && l > prevLift + 1) climbed = true;
    prevLift = l;
  }
  check("scrolling the hero: launcher never climbs", !climbed);
  check("after the hero: fully released", prevLift === 0, `lift=${prevLift}`);

  // Mid-page: should float normally, no lift.
  await page.evaluate(() => window.scrollTo({ top: 1400, behavior: "instant" }));
  await page.waitForTimeout(700);
  const mid = await read();
  check("mid-page: no lift applied", mid.lift === "0px", `lift=${mid.lift}`);
  check(
    "mid-page: sits near viewport bottom",
    mid.viewportH - mid.btnBottom < 40,
    `gap=${mid.viewportH - mid.btnBottom}`
  );

  // Bottom of page: should have parked above the divider.
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" })
  );
  await page.waitForTimeout(900);
  const end = await read();
  check(
    "at bottom: lift applied",
    parseInt(end.lift) > 0,
    `lift=${end.lift}`
  );
  check(
    "at bottom: launcher does not cross the divider",
    end.btnBottom <= end.stopTop + 2,
    `btnBottom=${end.btnBottom} stopTop=${end.stopTop}`
  );

  await page.screenshot({ path: `./.shots/chat-stop-${vp.name}.png` });
  await page.close();
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
