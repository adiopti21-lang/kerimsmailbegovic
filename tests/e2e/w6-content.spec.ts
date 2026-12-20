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

  /* Was "only introCaption/introTiers changed since c791aec" — a scope check
     for the security PR. SemifinalVersion2 rewrote the bio, hero and intro
     texts on purpose, so the check now guards only what must not drift
     without Kerim's sign-off: the GDPR consent and privacy texts. */
  test("W6.03 privacy notice and consent label unchanged", async ({ page }, testInfo) => {
    const field = (src: string, key: string) => {
      const m = src.match(new RegExp(`\\n\\s*${key}:\\s*\\n?\\s*("(?:[^"\\\\]|\\\\.)*")`));
      return m ? m[1] : null;
    };
    const before = execSync("git show c791aec:content/site.ts", { encoding: "utf8" });
    const now = execSync("git show HEAD:content/site.ts", { encoding: "utf8" });
    const rows: [string, string][] = [];
    let ok = true;
    for (const key of ["privacyNotice", "consentLabel"]) {
      const a = field(before, key);
      const b = field(now, key);
      const same = a !== null && a === b;
      ok &&= same;
      rows.push([key, same ? "unchanged" : `CHANGED or missing (c791aec: ${a?.slice(0, 40)}… / HEAD: ${b?.slice(0, 40)}…)`]);
    }
    await evidence(page, {
      id: "W6.03",
      title: "privacyNotice and consentLabel are the same as at c791aec",
      ok,
      rows,
    });
    await shot(page, testInfo);
    expect(ok).toBe(true);
  });
});
