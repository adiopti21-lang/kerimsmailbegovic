/* Prints the live geometry of the four header elements being positioned, in
   px and in cm, so the offsets are set from a measurement rather than from a
   guess about what "3 cm" currently is.

   Run: node scripts/measure-header.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const W = Number(process.env.W ?? 1906);

// CSS reference: 96 CSS px per inch, 2.54 cm per inch.
const PX_PER_CM = 96 / 2.54;
const cm = (px) => `${(px / PX_PER_CM).toFixed(2)}cm`;

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: W, height: 916 } });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(4000);

const m = await page.evaluate(() => {
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      l: Math.round(r.left),
      t: Math.round(r.top),
      r: Math.round(r.right),
      b: Math.round(r.bottom),
      w: Math.round(r.width),
      h: Math.round(r.height),
      cx: Math.round(r.left + r.width / 2),
      cy: Math.round(r.top + r.height / 2),
    };
  };
  const mandat = [...document.querySelectorAll("span")].find((s) =>
    /^Mandat\s/.test(s.textContent ?? "")
  );
  return {
    switch: box(document.querySelector("header button[aria-label]")),
    wordmark: box(document.querySelector("header a[aria-label]")),
    grb: box(document.querySelector('img[alt*="Grb"]')),
    eyebrow: box(
      [...document.querySelectorAll("span")].find((s) =>
        /^Op[ćc]ina Stari Grad/.test(s.textContent ?? "")
      )
    ),
    mandat: box(mandat),
    nav: box(document.querySelector("header nav")),
    vw: window.innerWidth,
  };
});
await browser.close();

console.log(`\nviewport ${m.vw}px\n`);
for (const [k, v] of Object.entries(m)) {
  if (!v || typeof v !== "object") continue;
  console.log(
    `${k.padEnd(9)} l=${String(v.l).padStart(5)} t=${String(v.t).padStart(4)} ` +
      `r=${String(v.r).padStart(5)} b=${String(v.b).padStart(4)} ` +
      `w=${String(v.w).padStart(4)} h=${String(v.h).padStart(3)} cx=${String(v.cx).padStart(5)}`
  );
}

const gap = m.mandat.t - m.switch.b;
const c2c = m.mandat.cy - m.switch.cy;
console.log(`
switch.bottom -> mandat.top   ${String(gap).padStart(4)}px  ${cm(gap)}
switch centre -> mandat centre ${String(c2c).padStart(3)}px  ${cm(c2c)}
grb.left from viewport edge    ${String(m.grb.l).padStart(3)}px  ${cm(m.grb.l)}
wordmark.left                  ${String(m.wordmark.l).padStart(3)}px  ${cm(m.wordmark.l)}
wordmark.left - grb.left       ${String(m.wordmark.l - m.grb.l).padStart(3)}px  ${cm(m.wordmark.l - m.grb.l)}
nav centre off viewport centre ${String(m.nav.cx - Math.round(m.vw / 2)).padStart(3)}px
`);
