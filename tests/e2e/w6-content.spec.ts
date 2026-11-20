import { execSync } from "node:child_process";
import { test, expect } from "@playwright/test";
import { startNext, shot, mark, evidence, type NextServer } from "./_helpers";
import { hero } from "../../content/site";

const PORT = 3206;
let server: NextServer;

test.beforeAll(async () => { server = await startNext(PORT); });
test.afterAll(async () => { await server.stop(); });

test.describe("W6 Intro separator leftovers", () => {
  test("W6.01 caption has one separator between parts", async ({ page }, testInfo) => {
    const expected = "Kerim Smailbegović · Općina Stari Grad";
    const html = await (await page.request.get(server.url + "/")).text();
    await page.goto(server.url + "/");
    await page.waitForSelector("[data-intro-name]", { state: "attached" });
    // The caption string is the combined form of introName + introTiers; it is
    // not rendered as one element, so the content value itself is the subject.
    const caption = hero.introCaption;
    const inHtml = html.includes(caption);
    await mark(page, "[data-intro-name]", `name: ${hero.introName}`, caption === expected);
    await shot(page, testInfo, "intro");
    await evidence(page, {
      id: "W6.01",
      title: "introCaption has one separator between parts",
      ok: caption === expected,
      rows: [["expected", expected], ["introCaption", caption], ["caption string present in served HTML", String(inHtml)]],
    });
    await shot(page, testInfo);
    expect(caption).toBe(expected);
    if (inHtml) expect(html).toContain(expected);
  });

  test("W6.02 tiers have no dangling separators", async ({ page }, testInfo) => {
    await page.goto(server.url + "/");
    const sel = "[data-intro-tiers] > span:first-child";
    await page.waitForSelector(sel, { state: "attached" });
    await page.waitForFunction((s) => (document.querySelector(s) as HTMLElement | null)?.offsetParent !== null
      && getComputedStyle(document.querySelector("[data-intro-tiers]")!).opacity === "1", sel, { timeout: 15_000 });
    const text = ((await page.locator(sel).textContent()) ?? "");
    await mark(page, sel, `tiers: "${text}"`, text === "Općina Stari Grad");
    await shot(page, testInfo);
    expect(text).toBe("Općina Stari Grad");
  });

  test("W6.03 privacy notice and bio unchanged", async ({ page }, testInfo) => {
    const diff = execSync("git diff c791aec -- content/site.ts", { encoding: "utf8" });
    const changed = diff.split("\n").filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
    const allowed = [/^[+-]\s*introCaption:/, /^[+-]\s*introTiers:/];
    const stray = changed.filter((l) => !allowed.some((re) => re.test(l)));
    await evidence(page, {
      id: "W6.03",
      title: "git diff c791aec -- content/site.ts touches only introCaption and introTiers",
      ok: stray.length === 0,
      rows: [...changed.map((l, i): [string, string] => [`changed line ${i + 1}`, l]), ["stray lines", String(stray.length)]],
    });
    await shot(page, testInfo);
    expect(stray).toEqual([]);
    expect(changed.length).toBeGreaterThan(0);
  });
});
