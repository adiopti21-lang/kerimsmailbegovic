/* One desktop dive frame, mid-descent, plain browser (no GL flags — the dive
   is DOM-only and the flags stop composited layers painting).
   Run: node scripts/shot-dive.mjs */
import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const p = await b.newPage({ viewport: { width: 1906, height: 916 } });
await p.goto("http://localhost:3002/?intro=1", { waitUntil: "load", timeout: 60_000 });
await p.waitForSelector("[data-intro-launch]", { timeout: 30_000 });
await p.waitForTimeout(3000);
await p.$eval("[data-intro-launch]", (el) => el.click());
await p.waitForSelector('[data-intro-stage="descent"]', { timeout: 15_000 });
await p.waitForTimeout(1300);
await p.screenshot({ path: "scripts/shots/s4b-d-dive.png" });
console.log("s4b-d-dive.png");
await b.close();
