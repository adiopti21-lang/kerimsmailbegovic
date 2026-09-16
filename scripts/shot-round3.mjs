/* Desktop footer + phone footer (no GL). Run: node scripts/shot-round3.mjs */
import { chromium } from "playwright-core";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const b = await chromium.launch({ executablePath: CHROME });
for (const [name, ctx] of [
  ["r3-d-footer", { viewport: { width: 1440, height: 900 } }],
  ["r3-m-footer", { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
]) {
  const p = await b.newPage(ctx);
  await p.goto("http://localhost:3002/?intro=0", { waitUntil: "load", timeout: 60_000 });
  await p.waitForTimeout(3000);
  const f = await p.$("footer");
  await f.scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  await f.screenshot({ path: `scripts/shots/${name}.png` });
  const m = await p.evaluate(() => {
    const q = (s) => document.querySelector(s)?.getBoundingClientRect();
    const line = document.querySelector("footer .border-b")?.getBoundingClientRect();
    const kont = [...document.querySelectorAll("footer p")].find(p => p.textContent.trim()==="Kontakt")?.parentElement.getBoundingClientRect();
    const emb = q("footer a[aria-label^='Kanton']");
    return { lineBottom: line?.bottom, kontBottom: kont?.bottom, gap: line && kont ? line.bottom - kont.bottom : null, emb: emb && { x: emb.x, w: emb.width, h: emb.height }, shell: q("footer .shell")?.x, vw: innerWidth };
  });
  console.log(name, JSON.stringify(m));
  await p.close();
}
await b.close();
