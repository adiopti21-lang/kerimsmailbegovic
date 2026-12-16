/* INI.FORM — živi test: popuni formular i POŠALJI ga na Web3Forms iz pravog
   browsera (server-side pozivi su na free planu blokirani, pa curl ne vrijedi).
   Prolaz = preusmjerenje na /hvala?ref=INI-... Šalje JEDAN pravi test e-mail
   na inbox forme (kerim-site-test → adi.opti21@gmail.com).

   Run: node scripts/test-initiative-form.mjs   (HEADED=1 za vidljiv prozor; SHOT_BASE za drugi host) */

import { chromium } from "playwright-core";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";

const browser = await chromium.launch({ executablePath: CHROME, headless: process.env.HEADED ? false : true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));

let w3f = null;
page.on("response", async (r) => {
  if (r.url().includes("api.web3forms.com/submit")) {
    w3f = { status: r.status(), body: await r.text().catch(() => "") };
  }
});

await page.goto(`${BASE}/?intro=0#kontakt`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.locator("#kontakt").scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
// Dev-mode hydration can lag; a click before it is a no-op, so retry.
const cta = page.locator("#kontakt button[aria-controls=inicijativa-forma]");
for (let attempt = 0; attempt < 6; attempt++) {
  await cta.click();
  if (await page.locator("#inicijativa-forma form").isVisible().catch(() => false)) break;
  await page.waitForTimeout(1500);
}
const form = page.locator("#inicijativa-forma form");
await form.waitFor({ state: "visible", timeout: 10000 });

await form.locator('input[name="ime"]').fill("TEST Claude (automatski)");
await form.locator('input[name="email"]').fill("test@example.com");
await form.locator('input[name="telefon"]').fill("061000000");
await form.locator('input[name="adresa"]').fill("Test adresa 1");
await form.locator('input[name="naslov"]').fill("[TEST] provjera Access Keya");
await form.locator('select[name="kategorija"]').selectOption({ index: 1 });
await form.locator('input[name="lokacija"]').fill("Test ulica");
await form.locator('textarea[name="opis"]').fill("Automatski test. Ignorisati.");
await form.locator('textarea[name="prijedlog"]').fill("Automatski test. Ignorisati.");
await form.locator('input[name="gdpr"]').check();
await form.locator('button[type="submit"]').click();

let ok = false;
try {
  await page.waitForURL(/\/hvala\?ref=INI-/, { timeout: 20000 });
  ok = true;
} catch {}

console.log("web3forms:", JSON.stringify(w3f));
console.log("url:", page.url());
console.log(ok ? "PASS  forma poslana, /hvala otvoren" : "FAIL  nema preusmjerenja");
await browser.close();
process.exit(ok ? 0 : 1);
