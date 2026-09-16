/* Phone footer only. Run: node scripts/shot-footer.mjs */
import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const p = await b.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto("http://localhost:3002/?intro=0", { waitUntil: "load", timeout: 60_000 });
await p.waitForTimeout(3500);
const f = await p.$("footer");
await f.scrollIntoViewIfNeeded();
await p.waitForTimeout(1500);
await f.screenshot({ path: "scripts/shots/s9-m-footer.png" });
console.log("s9-m-footer.png");
await b.close();
