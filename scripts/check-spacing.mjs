/* Two "these should be evenly spaced" claims, measured rather than eyeballed.

   HERO.QN  — the three quick-nav cells must be the same height on a phone.
              They looked uneven because the bar's bottom padding sat inside
              the divided run, giving the third cell no rule under it.

   CTA.JRN  — the four station circles must be the same distance apart. They
              were not: the rows were spaced with `space-y`, so a note that
              wrapped to two lines pushed the next circle further down and the
              first hop came out longer than the others.

   Run: node scripts/check-spacing.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const VIEWS = [
  { name: "phone", width: 412, height: 915 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "desktop", width: 1906, height: 916 },
];
const TOLERANCE = 2; // px

const browser = await chromium.launch({ executablePath: CHROME });
let failures = 0;

for (const v of VIEWS) {
  const page = await browser.newPage({ viewport: { width: v.width, height: v.height } });
  await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(2500);

  const m = await page.evaluate(() => {
    const out = {};

    // HERO.QN — cell heights.
    const qn = document.querySelector('nav[aria-label="Brzi pregled"]');
    if (qn) {
      const links = [...qn.querySelectorAll("a")];
      out.qn = links.map((a) => Math.round(a.getBoundingClientRect().height));
    }

    // CTA.JRN — circle centres down the page.
    const ol = [...document.querySelectorAll("ol")].find((o) =>
      /Vaš prijedlog/.test(o.textContent ?? "")
    );
    if (ol) {
      out.jrn = [...ol.querySelectorAll("li > span:last-of-type, li > span")]
        .filter((s) => s.querySelector("svg"))
        .map((s) => {
          const r = s.getBoundingClientRect();
          return Math.round(r.top + r.height / 2 + window.scrollY);
        });
    }
    return out;
  });
  await page.close();

  const spread = (arr) => Math.max(...arr) - Math.min(...arr);
  const gaps = (arr) => arr.slice(1).map((n, i) => n - arr[i]);

  console.log(`\n--- ${v.name} (${v.width}px) ---`);

  if (m.qn?.length) {
    const s = spread(m.qn);
    const ok = s <= TOLERANCE;
    if (!ok) failures++;
    console.log(
      `HERO.QN  cell heights ${m.qn.join(", ")}  spread ${s}px  ${ok ? "even" : "UNEVEN"}`
    );
  } else console.log("HERO.QN  <not found>");

  if (m.jrn?.length === 4) {
    const g = gaps(m.jrn);
    const s = spread(g);
    const ok = s <= TOLERANCE;
    if (!ok) failures++;
    console.log(
      `CTA.JRN  circle gaps ${g.join(", ")}  spread ${s}px  ${ok ? "even" : "UNEVEN"}`
    );
  } else console.log(`CTA.JRN  <found ${m.jrn?.length ?? 0} circles, expected 4>`);
}

await browser.close();
console.log(`\n${failures} check(s) failing (tolerance ${TOLERANCE}px)\n`);
process.exit(failures === 0 ? 0 : 1);
