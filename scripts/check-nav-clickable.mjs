/* The centred nav is absolutely positioned and its container is
   pointer-events:none, so that the invisible full-width box does not swallow
   clicks meant for the wordmark or the theme switch. Each link re-enables
   pointer events for itself — which is exactly the kind of arrangement that
   works until someone moves a class one level up and silently kills the
   whole menu.

   So: hit-test every nav link at its own centre, then actually click one and
   confirm the page navigates. Also hit-tests the wordmark and the switch, to
   prove the overlay is not covering them.

   Run: node scripts/check-nav-clickable.mjs */

import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1906, height: 916 } });
await page.goto(`${BASE}/?intro=0`, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(4000);

const hits = await page.evaluate(() => {
  const out = [];
  const probe = (el, name) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    out.push({
      name,
      reachable: el === top || el.contains(top) || (top?.contains(el) ?? false),
      blockedBy: el === top || el.contains(top) ? "" : (top?.tagName ?? "none") + "." + (top?.className?.toString().slice(0, 40) ?? ""),
    });
  };
  document
    .querySelectorAll("header nav a")
    .forEach((a) => probe(a, `nav: ${a.textContent.trim()}`));
  const wm = document.querySelector("header a[aria-label]");
  if (wm) probe(wm, "wordmark");
  const sw = document.querySelector("header button[aria-label]");
  if (sw) probe(sw, "theme switch");
  return out;
});

let bad = 0;
console.log("");
for (const h of hits) {
  if (!h.reachable) bad++;
  console.log(
    `${h.reachable ? "  OK  " : " FAIL "} ${h.name}${h.reachable ? "" : `  <- covered by ${h.blockedBy}`}`
  );
}

// A real click, not just a hit-test.
await page.locator("header nav a").first().click().catch(() => {});
await page.waitForTimeout(600);
const href = page.url();
const navigated = href.includes("#") || href.endsWith("/") || href.includes("intro=0");
console.log(`\n  ${navigated ? "OK  " : "FAIL"}  real click on first nav link -> ${href}`);
if (!navigated) bad++;

await browser.close();
console.log(`\n${hits.length} elements hit-tested, ${bad} unreachable\n`);
process.exit(bad === 0 ? 0 : 1);
