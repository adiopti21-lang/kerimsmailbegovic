/* "Mandat 2024–2028" is supposed to sit centred under the theme switch, not
   merely pushed right. That is a claim about two centres lining up, so it is
   worth measuring rather than eyeballing: the offset that achieves it depends
   on the rendered width of the text, which changes with the font, the size
   and the letter-spacing — any of which could be edited later without anyone
   remembering this constraint.

   Also checks the page has not gained a horizontal scrollbar, since the
   offset deliberately overhangs the shell's content edge.

   Run: node scripts/check-mandate-axis.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const TOLERANCE = 4; // px

/* Only widths at or above 1440, where the offset applies. Below that the line
   is plainly right-aligned by design — see the comment in Hero.tsx — so
   checking narrower viewports here would assert a rule that does not exist. */
const WIDTHS = [1440, 1536, 1600, 1813, 1920];

const browser = await chromium.launch({ executablePath: CHROME });
let failures = 0;

console.log("\n width   toggle-cx  mandat-cx   delta   scrollbar   verdict");

for (const width of WIDTHS) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(900);

  const m = await page.evaluate(() => {
    const toggle = document.querySelector("header button[aria-label]");
    const mandat = [...document.querySelectorAll("span")].find((s) =>
      /^Mandat\s/.test(s.textContent ?? "")
    );
    if (!toggle || !mandat) return null;
    const t = toggle.getBoundingClientRect();
    const b = mandat.getBoundingClientRect();
    return {
      toggleCx: t.left + t.width / 2,
      mandatCx: b.left + b.width / 2,
      mandatRight: b.right,
      visible: getComputedStyle(mandat).display !== "none",
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
  await page.close();

  if (!m) {
    console.log(`${String(width).padStart(5)}   <elements not found>`);
    failures++;
    continue;
  }
  if (!m.visible) {
    console.log(`${String(width).padStart(5)}   <mandat hidden at this width>`);
    continue;
  }

  const delta = m.mandatCx - m.toggleCx;
  const aligned = Math.abs(delta) <= TOLERANCE;
  const clipped = m.mandatRight > width;
  const ok = aligned && !m.overflow && !clipped;
  if (!ok) failures++;

  console.log(
    `${String(width).padStart(5)} ${m.toggleCx.toFixed(0).padStart(10)} ` +
      `${m.mandatCx.toFixed(0).padStart(10)} ${delta.toFixed(1).padStart(7)} ` +
      `${(m.overflow ? "YES" : "no").padStart(11)}   ` +
      (ok
        ? "aligned"
        : `${!aligned ? "OFF-AXIS " : ""}${m.overflow ? "OVERFLOW " : ""}${clipped ? "CLIPPED" : ""}`)
  );
}

await browser.close();
console.log(
  `\n${WIDTHS.length} widths checked, ${failures} failing (tolerance ${TOLERANCE}px)\n`
);
process.exit(failures === 0 ? 0 : 1);
