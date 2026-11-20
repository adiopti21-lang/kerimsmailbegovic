import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { assertDevCredentials, assertDevTarget } from "../_guard/dev-only";
import { startNext, mark, type NextServer } from "./_helpers";

/* The REAL end-to-end proof for the initiative form. Web3Forms free plans
   probably refuse server-side submissions (see I1.02 in tests/int), so this
   drives the real site in a real browser, which is how citizens submit.

   It sends one real e-mail, so it is skipped unless BOTH INT_SEND=1 and
   NEXT_PUBLIC_WEB3FORMS_KEY are set. The key is baked into the bundle at build
   time, so this spec builds its own copy into NEXT_DIST_DIR=.next-int. */

const PORT = 3209;
const DIST = ".next-int";
/* The form uses NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE when it is non-empty, else
   NEXT_PUBLIC_WEB3FORMS_KEY; either one enables this spec. Both are passed on
   to the build as set (an override also prefixes the subject with [TEST]). */
const KEY = (process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "").trim();
const KEY_OVERRIDE = (process.env.NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE ?? "").trim();
const keyEnv = { NEXT_PUBLIC_WEB3FORMS_KEY: KEY, NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: KEY_OVERRIDE };
const enabled = process.env.INT_SEND === "1" && (KEY !== "" || KEY_OVERRIDE !== "");
const reason = "sends a real e-mail: needs INT_SEND=1 and NEXT_PUBLIC_WEB3FORMS_KEY (or ..._KEY_OVERRIDE)";
const CAPTCHA = "captcha enabled: run with a key whose captcha is off, or solve manually";

let server: NextServer;

/* tests/e2e/_helpers.ts shot() only accepts W/ROOT ids, so this is the same
   thing for I1.* ids: report/shots/<id>[-suffix].png, attached to the test. */
async function shotI1(page: Page, testInfo: TestInfo, suffix = ""): Promise<void> {
  mkdirSync("report/shots", { recursive: true });
  const path = `report/shots/I1.09${suffix ? "-" + suffix : ""}.png`;
  await page.screenshot({ path, fullPage: false });
  await testInfo.attach(suffix || "evidence", { path, contentType: "image/png" });
}

test.describe("I1 real form submission", () => {
  test.skip(!enabled, reason);
  if (enabled) {
    // Fail loudly rather than build and send with production credentials.
    assertDevCredentials(process.env);
    assertDevTarget(`http://localhost:${PORT}`);
  }

  test.beforeAll(async () => {
    test.setTimeout(600_000);
    execSync("node_modules/.bin/next build", {
      stdio: "inherit",
      env: { ...process.env, ...keyEnv, NEXT_DIST_DIR: DIST },
    });
    server = await startNext(PORT, { NEXT_DIST_DIR: DIST, ...keyEnv });
  });

  test.afterAll(async () => {
    await server?.stop();
    rmSync(DIST, { recursive: true, force: true });
  });

  test("I1.09 real form submit reaches Web3Forms", async ({ page }, testInfo) => {
    await page.goto(server.url + "/");
    // Contact.tsx opens the form on this window event (same as its CTA button).
    await page.waitForSelector("#kontakt", { state: "attached" });
    await page.evaluate(() => window.dispatchEvent(new Event("open-initiative-form")));
    const form = page.locator("#inicijativa-forma form");
    await form.waitFor({ state: "visible" });

    test.skip(
      (await page.locator('iframe[src*="hcaptcha"], .h-captcha, [data-hcaptcha]').count()) > 0,
      CAPTCHA,
    );

    await form.locator("#if-ime").fill("[TEST] Provjera isporuke");
    await form.locator("#if-email").fill("test@example.com");
    await form.locator("#if-tel").fill("000000");
    await form.locator("#if-adresa").fill("[TEST] adresa");
    await form.locator("#if-naslov").fill("[TEST] Provjera isporuke formulara");
    await form.locator("#if-kat").selectOption({ index: 1 });
    await form.locator("#if-lok").fill("[TEST] lokacija");
    await form.locator("#if-opis").fill("[TEST] Automatska provjera. Nije potrebna radnja.");
    await form.locator("#if-prij").fill("[TEST] Automatska provjera. Nije potrebna radnja.");
    await form.locator('input[name="gdpr"]').check();
    await mark(page, "#inicijativa-forma form", "I1.09 filled with [TEST] data");
    await shotI1(page, testInfo, "filled");

    const responseP = page.waitForResponse(
      (r) => r.url().includes("api.web3forms.com") && r.request().method() === "POST",
      { timeout: 45_000 },
    );
    await form.locator('button[type="submit"]').click();
    const response = await responseP;
    // Read the body before the page navigates away.
    const data = (await response.json().catch(() => null)) as { success?: boolean; message?: string } | null;

    test.skip(data?.success !== true && /captcha/i.test(data?.message ?? ""), CAPTCHA);
    expect(data?.success, `Web3Forms answered HTTP ${response.status()}: ${data?.message ?? "(no message)"}`).toBe(true);

    await page.waitForURL(/\/hvala\?ref=INI-\d{6}-[A-Z2-9]{4}$/, { timeout: 15_000 });
    await mark(page, "main, section", `landed on ${new URL(page.url()).search}`);
    await shotI1(page, testInfo, "thanks");
    expect(page.url()).toMatch(/\/hvala\?ref=INI-\d{6}-[A-Z2-9]{4}$/);
  });
});
