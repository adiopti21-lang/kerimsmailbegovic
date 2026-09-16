/* Phone hero, no GL. Run: node scripts/shot-hero-phone.mjs */
import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const p = await b.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto("http://localhost:3002/?intro=0", { waitUntil: "load", timeout: 60_000 });
await p.waitForTimeout(3500);
await p.screenshot({ path: "scripts/shots/r4-m-hero.png" });
console.log(JSON.stringify(await p.evaluate(() => { const h = document.querySelector("h1").getBoundingClientRect(); const img = document.querySelector("section img")?.getBoundingClientRect(); return { h1: { top: h.top, bottom: h.bottom }, img: img && { top: img.top, bottom: img.bottom, h: img.height }, vh: innerHeight }; })));
await b.close();
