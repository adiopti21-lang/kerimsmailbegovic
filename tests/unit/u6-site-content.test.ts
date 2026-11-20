import { describe, it, expect } from "vitest";
import { hero } from "@/content/site";
import { hasDanglingSeparators } from "@/lib/text";

const introFields = Object.entries(hero).filter(
  ([key, value]) => key.startsWith("intro") && typeof value === "string",
) as [string, string][];

describe("intro text", () => {
  it("has the exact caption", () => {
    expect(hero.introCaption).toBe("Kerim Smailbegović · Općina Stari Grad");
  });

  it("has the exact tiers line", () => {
    expect(hero.introTiers).toBe("Općina Stari Grad");
  });

  it("finds the intro fields", () => {
    expect(introFields.length).toBeGreaterThanOrEqual(3);
  });

  for (const [key, value] of introFields) {
    it(`${key} has no dangling separators or double spaces`, () => {
      expect(hasDanglingSeparators(value)).toBe(false);
      expect(value).not.toMatch(/ {2}/);
    });
  }
});

describe("hasDanglingSeparators", () => {
  it("is true for a leading or trailing separator", () => {
    expect(hasDanglingSeparators(" · a ·")).toBe(true);
  });

  it("is true for a doubled separator", () => {
    expect(hasDanglingSeparators("a · · b")).toBe(true);
  });

  it("is false for a well formed line", () => {
    expect(hasDanglingSeparators("a · b")).toBe(false);
  });
});
