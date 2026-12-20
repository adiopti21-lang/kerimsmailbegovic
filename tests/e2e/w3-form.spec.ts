import { test, expect, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { startNext, shot, mark, evidence, NEXT_BUILD_CMD, type NextServer } from "./_helpers";
import { installStubs, type Recorded } from "./w3/stubs";

/* Reduced motion switches off Lenis smooth-scroll and the reveal animations (the site honours the
   OS preference), so scrolled-to elements stay where the marker boxes are drawn. */
test.use({ reducedMotion: "reduce" });

const FORM = 'form[aria-label="Prijava vijećničke inicijative"]';
const SUBMIT = `${FORM} button[type="submit"]`;
const GDPR = `${FORM} input[name="gdpr"]`;
const CAPTCHA = '.h-captcha[data-captcha="true"]';

async function openForm(page: Page, base: string) {
  await page.goto(base + "/");
  await page.locator('button[aria-controls="inicijativa-forma"]').click();
  await page.locator(FORM).waitFor();
}

async function fill(page: Page) {
  const f = page.locator(FORM);
  await f.locator('[name="ime"]').fill("Test Osoba");
  await f.locator('[name="email"]').fill("test@example.com");
  await f.locator('[name="telefon"]').fill("061000000");
  await f.locator('[name="adresa"]').fill("Testna ulica 1, Sarajevo");
  await f.locator('[name="naslov"]').fill("Testna inicijativa");
  await f.locator('[name="kategorija"]').selectOption({ index: 1 });
  await f.locator('[name="lokacija"]').fill("Testna ulica, MZ Test");
  await f.locator('[name="opis"]').fill("Opis testnog problema.");
  await f.locator('[name="prijedlog"]').fill("Prijedlog testnog rješenja.");
}

async function solve(page: Page) {
  await page.locator("[data-fake-captcha]").waitFor({ timeout: 4000 }).catch(() => {});
  await page.evaluate(() => (window as unknown as { __solveCaptcha?: () => void }).__solveCaptcha?.());
}

/* The page runs smooth-scroll + a WebGL hero; Playwright's scroll-into-view click can stall
   on it, so form controls are clicked at DOM level (still a real click event). */
const press = (page: Page, sel: string) => page.locator(sel).evaluate((el: HTMLElement) => el.click());
const tick = async (page: Page) => { if (!(await page.locator(GDPR).isChecked())) await press(page, GDPR); };

/* mark() scrolls its target to the centre, which would leave an earlier box stale. Mark the
   first element (scrolls once), then neutralise scrolling so the next boxes land in place. */
const markNoScroll = async (page: Page, sel: string, label: string) => {
  await page.evaluate(() => { Element.prototype.scrollIntoView = () => {}; });
  await mark(page, sel, label, true);
};

const settle = (page: Page) => page.waitForTimeout(600);

test.describe("W3 form (key from env)", () => {
  let srv: NextServer;
  let rec: Recorded;
  test.beforeAll(async () => { srv = await startNext(3203); });
  test.afterAll(async () => { await srv?.stop(); });
  test.beforeEach(async ({ page }) => { rec = await installStubs(page); });

  test("W3.01 sends the key from NEXT_PUBLIC_WEB3FORMS_KEY", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await fill(page);
    await tick(page);
    await solve(page);
    await press(page, SUBMIT);
    await expect.poll(() => rec.payloads.length, { timeout: 5000 }).toBe(1);
    const src = readFileSync("components/InicijativaForm.tsx", "utf8");
    const noPlaceholder = !src.includes("OVDJE_CE_KORISNIK_UBACITI_KLJUC");
    await evidence(page, {
      id: "W3.01", title: "access_key comes from NEXT_PUBLIC_WEB3FORMS_KEY", ok: rec.payloads[0].access_key === "test-key" && noPlaceholder,
      rows: [["payload.access_key", rec.payloads[0].access_key], ["placeholder removed from source", String(noPlaceholder)]],
    });
    await shot(page, testInfo, "payload");
    expect(rec.payloads[0].access_key).toBe("test-key");
    expect(noPlaceholder).toBe(true);
  });

  test("W3.03 blocks submit without consent", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await fill(page);
    await solve(page);
    await press(page, SUBMIT);
    const err = page.locator('[data-testid="gdpr-error"]');
    await expect(err).toBeVisible();
    await settle(page);
    expect(rec.payloads.length).toBe(0);
    await mark(page, '[data-testid="gdpr-error"]', "W3.03 error next to unticked consent box", true);
    await markNoScroll(page, GDPR, "unticked");
    await shot(page, testInfo);
  });

  test("W3.04 sends the real consent value", async ({ page }, testInfo) => {
    // unticked: never sent as "Da"
    await openForm(page, srv.url);
    await fill(page);
    await solve(page);
    await press(page, SUBMIT);
    await settle(page);
    expect(rec.payloads.filter((p) => p["GDPR saglasnost"] === "Da").length).toBe(0);
    expect(rec.payloads.length).toBe(0);
    // ticked: sent as "Da"
    await tick(page);
    await press(page, SUBMIT);
    await expect.poll(() => rec.payloads.length, { timeout: 5000 }).toBe(1);
    const v = rec.payloads[0]["GDPR saglasnost"];
    await evidence(page, {
      id: "W3.04", title: "GDPR value follows the checkbox", ok: v === "Da",
      rows: [["unticked submit: requests sent", "0"], ["ticked: payload['GDPR saglasnost']", v]],
    });
    await shot(page, testInfo, "payload");
    expect(v).toBe("Da");
  });

  test("W3.05 renders the captcha", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await page.locator("[data-fake-captcha]").waitFor({ timeout: 5000 });
    await expect(page.locator(CAPTCHA)).toHaveCount(1);
    await settle(page);
    expect(rec.scriptRequests).toBe(1);
    await mark(page, CAPTCHA, "W3.05 .h-captcha[data-captcha] rendered, script requested once", true);
    await shot(page, testInfo);
  });

  test("W3.06 blocks submit until captcha solved", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await fill(page);
    await tick(page);
    await page.locator("[data-fake-captcha]").waitFor({ timeout: 5000 });
    await press(page, SUBMIT);
    await expect(page.locator('[data-testid="captcha-error"]')).toBeVisible();
    await settle(page);
    expect(rec.payloads.length).toBe(0);
    await mark(page, '[data-testid="captcha-error"]', "W3.06 unsolved: submit blocked", true);
    await shot(page, testInfo, "blocked");
    await solve(page);
    await press(page, SUBMIT);
    await expect.poll(() => rec.payloads.length, { timeout: 5000 }).toBe(1);
    expect(rec.payloads[0]["h-captcha-response"]).toBe("test-token");
    await evidence(page, {
      id: "W3.06", title: "request is sent only after the captcha is solved", ok: true,
      rows: [["requests before solve", "0"], ["payload['h-captcha-response']", rec.payloads[0]["h-captcha-response"]]],
    });
    await shot(page, testInfo, "payload");
  });

  test("W3.07 drops honeypot submissions silently", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await fill(page);
    await tick(page);
    await page.evaluate((sel) => (document.querySelector(sel) as HTMLInputElement).click(), `${FORM} input[name="botcheck"]`);
    await solve(page);
    await press(page, SUBMIT);
    await page.waitForURL(/\/hvala\?ref=INI-/);
    await settle(page);
    expect(rec.payloads.length).toBe(0);
    await expect(page.getByRole("heading", { name: /Inicijativa je poslana/ })).toBeVisible();
    await mark(page, "h1", "W3.07 honeypot filled: normal success page, 0 requests", true);
    await shot(page, testInfo);
  });

  test("W3.08 keeps the reference and thank-you flow", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await fill(page);
    await tick(page);
    await solve(page);
    await press(page, SUBMIT);
    await page.waitForURL(/\/hvala\?ref=/);
    const ref = new URL(page.url()).searchParams.get("ref")!;
    expect(ref).toMatch(/^INI-\d{6}-[A-Z0-9]{4}$/);
    expect(rec.payloads.length).toBe(1);
    expect(rec.payloads[0]["Referentni broj"]).toBe(ref);
    await expect(page.getByText(ref, { exact: true }).first()).toBeVisible();
    await mark(page, "p.select-all", `W3.08 ref ${ref} (same as payload)`, true);
    await shot(page, testInfo);
  });
});

test.describe("W3 form (no key build)", () => {
  let srv: NextServer;
  let rec: Recorded;
  test.beforeAll(async () => {
    test.setTimeout(240_000);
    if (!existsSync(".next-nokey/BUILD_ID") || process.env.REBUILD === "1") {
      execSync(NEXT_BUILD_CMD, {
        stdio: "inherit",
        env: { ...process.env, NEXT_DIST_DIR: ".next-nokey", NEXT_PUBLIC_WEB3FORMS_KEY: "", NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "" },
      });
    }
    srv = await startNext(3213, { NEXT_DIST_DIR: ".next-nokey" });
  });
  test.afterAll(async () => { await srv?.stop(); });
  test.beforeEach(async ({ page }) => { rec = await installStubs(page); });

  test("W3.02 shows unavailable state without a key", async ({ page }, testInfo) => {
    await openForm(page, srv.url);
    await fill(page);
    const msg = page.locator('[data-testid="form-unavailable"]');
    await expect(msg).toBeVisible();
    await expect(page.locator(SUBMIT)).toBeDisabled();
    await page.locator(FORM).evaluate((f: HTMLFormElement) => f.requestSubmit());
    await settle(page);
    expect(rec.payloads.length).toBe(0);
    await mark(page, '[data-testid="form-unavailable"]', "W3.02 form not available (no key)", true);
    await markNoScroll(page, SUBMIT, "submit disabled, 0 requests");
    await shot(page, testInfo);
  });
});
