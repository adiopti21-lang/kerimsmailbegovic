/* INI.FORM — proves the initiative form renders and behaves.

   The ONLY button for the form is the CTA in the Kontakt section (`CTA`); the
   Inicijative section (`INI`) must have none. Desktop + phone, light + dark:
   opens the form from the CTA, shoots it, submits with the placeholder key
   (must show the not-configured error, not navigate), checks the chat's
   "Otvorite formular" link opens it too, and shoots /hvala with a reference.
   Page shots run WITHOUT GL flags (see CLAUDE.md).

   Run: node scripts/shot-form.mjs   -> scripts/out/form-*.png */

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.SHOT_BASE ?? "http://localhost:3002";
const OUT = fileURLToPath(new URL("./out/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
let fail = 0;
const check = (label, ok, d = "") => {
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label} ${ok ? "" : d}`);
  if (!ok) fail++;
};

for (const [name, vp, mobile] of [
  ["desktop", { width: 1440, height: 900 }, false],
  ["phone", { width: 412, height: 915 }, true],
]) {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({
      viewport: vp,
      deviceScaleFactor: 1,
      isMobile: mobile,
      hasTouch: mobile,
      colorScheme: theme,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript((th) => {
      try { localStorage.setItem("theme", th); } catch {}
    }, theme);

    await page.goto(`${BASE}/?intro=0`, { waitUntil: "networkidle" });

    check(
      `${name}/${theme}: Inicijative section has no form button`,
      (await page.locator("#inicijative").getByRole("button", { name: /Predložite inicijativu/ }).count()) === 0,
    );

    await page.locator("#kontakt").scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);

    // Dev-mode hydration can lag; a click before it is a no-op, so retry.
    const cta = page.locator("#kontakt button[aria-controls=inicijativa-forma]");
    for (let attempt = 0; attempt < 4; attempt++) {
      await cta.click();
      if (await page.locator("#inicijativa-forma form").isVisible().catch(() => false)) break;
      await page.waitForTimeout(1200);
    }
    await page.waitForSelector("#inicijativa-forma form", { timeout: 8000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}form-${name}-${theme}.png` });
    check(`${name}/${theme}: CTA opens the form`, await page.locator("#inicijativa-forma form").isVisible());
    check(
      `${name}/${theme}: CTA now says Zatvori formu`,
      (await page.locator("#kontakt").getByRole("button", { name: "Zatvori formu" }).count()) === 1,
    );

    if (theme === "light") {
      const f = page.locator("#inicijativa-forma");
      check(`${name}: attachment note mentions the reference number`, /referentni broj/i.test(await f.innerText()));
      await f.locator("#if-ime").fill("Test Građanin");
      await f.locator("#if-email").fill("test@example.com");
      await f.locator("#if-tel").fill("061123456");
      await f.locator("#if-adresa").fill("Testna 1, Sarajevo");
      await f.locator("#if-naslov").fill("Test inicijativa");
      await f.locator("#if-kat").selectOption({ index: 1 });
      await f.locator("#if-lok").fill("Vratnik");
      await f.locator("#if-opis").fill("Opis problema.");
      await f.locator("#if-prij").fill("Prijedlog rješenja.");
      await f.locator('input[name="gdpr"]').check();
      await f.getByRole("button", { name: "Pošalji inicijativu" }).click();
      await page.waitForTimeout(400);
      check(
        `${name}: placeholder key shows not-configured error, stays on page`,
        (await f.getByRole("alert").count()) === 1 && !page.url().includes("/hvala"),
        page.url(),
      );
      await page.screenshot({ path: `${OUT}form-${name}-error.png` });

      await cta.click(); // now "Zatvori formu"
      await page.waitForTimeout(200);
      check(`${name}: form closes`, (await page.locator("#inicijativa-forma").count()) === 0);

      const launcher = page.locator("button:has-text('Pitajte Kerima'), button[aria-label*='Pitajte']").first();
      await launcher.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}form-${name}-chat.png` });
      await page.getByRole("button", { name: "Otvorite formular" }).click();
      await page.waitForSelector("#inicijativa-forma form");
      check(`${name}: chat link opens the form`, true);
    }

    check(`${name}/${theme}: no page errors`, errors.length === 0, errors.join(" | "));
    await ctx.close();
  }
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/hvala?ref=INI-261113-K7M2&intro=0`, { waitUntil: "networkidle" });
await page.waitForTimeout(2800);
await page.screenshot({ path: `${OUT}hvala.png` });
check("/hvala shows the title", await page.getByText("Inicijativa je poslana!").isVisible());
check("/hvala shows the reference number", await page.getByText("INI-261113-K7M2").isVisible());
check("/hvala back link goes to /", (await page.getByRole("link", { name: "Vrati se na početnu" }).getAttribute("href")) === "/");
await page.goto(`${BASE}/hvala?ref=<script>&intro=0`, { waitUntil: "networkidle" });
check("/hvala ignores a malformed reference", (await page.getByText("Referentni broj").count()) === 0);

await browser.close();
console.log(fail ? `\n${fail} FAILED` : "\nall passed");
process.exit(fail ? 1 : 0);
