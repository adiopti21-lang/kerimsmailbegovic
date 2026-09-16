/* Verifies the footer hover rule paints under the WORDS, not across the
   column.

   `.link-underline` animates background-size to 100%, and 100% means "the
   element box" — so the test is not whether the rule fires but whether each
   link's box is content-sized. A `block` link in a 300px column paints a
   300px line under a 180px address. Compared against the text's own measured
   width via a Range, which is the only number that does not lie.

   Run: node scripts/check-underlines.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1906, height: 916 } });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(1200);

const rows = await page.evaluate(() => {
  const textWidth = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    // Widest client rect: an inline-flex link reports one rect per line box.
    return Math.max(0, ...[...r.getClientRects()].map((b) => b.width));
  };

  const out = [];
  for (const section of ["Stranica", "Kontakt"]) {
    const head = [...document.querySelectorAll("footer p")].find(
      (p) => p.textContent.trim() === section
    );
    if (!head) continue;
    const col = head.parentElement;
    const colW = col.getBoundingClientRect().width;
    for (const a of col.querySelectorAll("a")) {
      const box = a.getBoundingClientRect().width;
      out.push({
        section,
        label: a.textContent.trim().slice(0, 34),
        colW: Math.round(colW),
        boxW: Math.round(box),
        textW: Math.round(textWidth(a)),
        display: getComputedStyle(a).display,
      });
    }
  }
  return out;
});

await browser.close();

console.log(
  "\nsection   display       col   box   text   verdict".padEnd(10) + "\n"
);
let bad = 0;
for (const r of rows) {
  // The box may exceed the text a little (icon + gap); it must not approach
  // the column width, which is the failure this checks for.
  const spansColumn = r.boxW > r.colW * 0.92;
  const verdict = spansColumn ? "SPANS COLUMN <-- bad" : "content-width ok";
  if (spansColumn) bad++;
  console.log(
    `${r.section.padEnd(9)} ${r.display.padEnd(12)} ${String(r.colW).padStart(4)} ` +
      `${String(r.boxW).padStart(5)} ${String(r.textW).padStart(6)}   ${verdict}`
  );
  console.log(`          "${r.label}"`);
}
console.log(
  `\n${rows.length} links checked, ${bad} spanning the column` +
    (bad === 0 ? "  — all content-width\n" : "\n")
);
process.exit(bad === 0 ? 0 : 1);
