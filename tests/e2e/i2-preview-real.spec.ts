import { mkdirSync } from "node:fs";
import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { mark } from "./_helpers";

/* Real end-to-end proof on the Vercel PREVIEW deployment (never production).
   Sends real "[TEST]" e-mails (Web3Forms test key) and "[TEST]" Telegram messages
   (dev bot). Skipped unless INT_SEND=1, PREVIEW_URL and VERCEL_AUTOMATION_BYPASS_SECRET are set. */

const PREVIEW_URL = (process.env.PREVIEW_URL ?? "").trim().replace(/\/$/, "");
const SECRET = (process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "").trim();
const enabled = process.env.INT_SEND === "1" && PREVIEW_URL !== "" && SECRET !== "";
const PREVIEW_HOST = /^kerimsmailbegovic-[a-z0-9-]+-ad-ss\.vercel\.app$/;

/* Small self-contained guard (to be replaced by the shared guard module). */
function assertNotProduction(): void {
  const host = new URL(PREVIEW_URL).host;
  if (!PREVIEW_HOST.test(host)) {
    throw new Error(`refusing to run real-send tests against production (host "${host}" is not a preview host)`);
  }
  if ((process.env.TELEGRAM_BOT_TOKEN ?? "").trim() !== "") {
    throw new Error("refusing to run real-send tests: TELEGRAM_BOT_TOKEN (prod bot) is loaded in the test env");
  }
}

async function shotI2(page: Page, testInfo: TestInfo, id: string, suffix = ""): Promise<void> {
  mkdirSync("report/shots", { recursive: true });
  const path = `report/shots/${id}${suffix ? "-" + suffix : ""}.png`;
  await page.screenshot({ path, fullPage: false });
  await testInfo.attach(suffix || "evidence", { path, contentType: "image/png" });
}

test.describe("I2 preview real sends", () => {
  test.skip(!enabled, "needs INT_SEND=1, PREVIEW_URL and VERCEL_AUTOMATION_BYPASS_SECRET");
  test.describe.configure({ mode: "serial" });
  test.use({ reducedMotion: "reduce" });

  test.beforeEach(async ({ page }) => {
    assertNotProduction();
    // Sets the bypass cookie; headers are not used so they cannot leak to third-party hosts.
    await page.goto(
      `${PREVIEW_URL}/?intro=0&x-vercel-protection-bypass=${SECRET}&x-vercel-set-bypass-cookie=true`,
    );
  });

  test("I2.01 preview form submit reaches Web3Forms", async ({ page }, testInfo) => {
    await page.waitForSelector("#kontakt", { state: "attached" });
    await page.evaluate(() => window.dispatchEvent(new Event("open-initiative-form")));
    const form = page.locator("#inicijativa-forma form");
    await form.waitFor({ state: "visible" });
    test.skip(
      (await page.locator('iframe[src*="hcaptcha"], .h-captcha, [data-hcaptcha]').count()) > 0,
      "captcha enabled",
    );
    await form.locator("#if-ime").fill("[TEST] Provjera isporuke");
    await form.locator("#if-email").fill("test@example.com");
    await form.locator("#if-tel").fill("000000");
    await form.locator("#if-adresa").fill("[TEST] adresa");
    await form.locator("#if-naslov").fill("[TEST] Provjera isporuke formulara (preview)");
    await form.locator("#if-kat").selectOption({ index: 1 });
    await form.locator("#if-lok").fill("[TEST] lokacija");
    await form.locator("#if-opis").fill("[TEST] Automatska provjera. Nije potrebna radnja.");
    await form.locator("#if-prij").fill("[TEST] Automatska provjera. Nije potrebna radnja.");
    await form.locator('input[name="gdpr"]').check();
    await mark(page, "#inicijativa-forma form", "I2.01 filled with [TEST] data");
    await shotI2(page, testInfo, "I2.01", "filled");

    const responseP = page.waitForResponse(
      (r) => r.url().includes("api.web3forms.com") && r.request().method() === "POST",
      { timeout: 45_000 },
    );
    await form.locator('button[type="submit"]').click();
    const response = await responseP;
    const data = (await response.json().catch(() => null)) as { success?: boolean; message?: string } | null;
    expect(data?.success, `Web3Forms answered HTTP ${response.status()}: ${data?.message ?? "(no message)"}`).toBe(true);
    await page.waitForURL(/\/hvala\?ref=INI-\d{6}-[A-Z2-9]{4}$/, { timeout: 15_000 });
    await mark(page, "main, section", `landed on ${new URL(page.url()).search}`);
    await shotI2(page, testInfo, "I2.01", "thanks");
  });

  test("I2.02 preview chat message reaches the dev bot", async ({ page }, testInfo) => {
    await page.getByRole("button", { name: "Pitajte Kerima" }).dispatchEvent("click");
    await page.locator("#cw-q").fill("[TEST] preview chat check");
    await page.getByRole("button", { name: "Nastavite" }).dispatchEvent("click");
    await page.locator("#cw-name").fill("[TEST] Provjera");
    await page.locator("#cw-contact").fill("test@example.com");
    const responseP = page.waitForResponse(
      (r) => r.url().includes("/api/chat") && r.request().method() === "POST",
      { timeout: 30_000 },
    );
    await page.getByRole("button", { name: "Pošalji" }).dispatchEvent("click");
    const response = await responseP;
    expect(response.status()).toBe(200);
    await expect(page.getByText("Poslano", { exact: true })).toBeVisible();
    await mark(page, "#chat-panel", "I2.02 chat: 200, relayed to dev bot");
    await shotI2(page, testInfo, "I2.02");
  });

  test("I2.03 preview chat API relays to the dev bot", async ({ page }) => {
    const origin = new URL(PREVIEW_URL).origin;
    const res = await page.request.post(`${PREVIEW_URL}/api/chat`, {
      headers: { Origin: origin, "Content-Type": "application/json" },
      data: {
        name: "[TEST] Provjera",
        contact: "test@example.com",
        neighbourhood: "[TEST]",
        message: "[TEST] preview API check",
        website: "",
        origin: "chat-widget",
      },
    });
    expect(res.status(), await res.text()).toBe(200);
  });

  test("I2.04 preview rejects a foreign origin", async ({ page }) => {
    const res = await page.request.post(`${PREVIEW_URL}/api/chat`, {
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      data: {
        name: "[TEST] Provjera",
        contact: "test@example.com",
        neighbourhood: "[TEST]",
        message: "[TEST] foreign origin must be rejected",
        website: "",
        origin: "chat-widget",
      },
    });
    expect(res.status()).toBe(403);
  });
});
