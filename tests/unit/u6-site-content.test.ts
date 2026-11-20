import { describe, it, expect } from "vitest";
import { hero } from "@/content/site";
import { hasDanglingSeparators } from "@/lib/text";

const introFields = Object.entries(hero).filter(
  ([key, value]) => key.startsWith("intro") && typeof value === "string",
) as [string, string][];

describe("intro text", () => {
  it.each([
    ["introCaption", hero.introCaption, "Kerim Smailbegović · Općina Stari Grad"],
    ["introName", hero.introName, "Kerim Smailbegović"],
    ["introTiers", hero.introTiers, "Općina Stari Grad"],
  ])("%s has the exact text", (_key, actual, expected) => {
    expect(actual).toBe(expected);
  });

  it("finds every intro field", () => {
    expect(introFields.map(([key]) => key).sort()).toEqual(["introCaption", "introName", "introTiers"]);
  });

  it.each(introFields)("%s has no dangling separators or double spaces", (_key, value) => {
    expect(hasDanglingSeparators(value)).toBe(false);
    expect(value).not.toMatch(/ {2}/);
  });
});

describe("hasDanglingSeparators", () => {
  it.each([
    [" · a ·", true],
    ["a · · b", true],
    ["· a", true],
    ["a ·", true],
    ["a · b", false],
    ["a", false],
    ["", false],
  ])("%j -> %s", (input, expected) => {
    expect(hasDanglingSeparators(input)).toBe(expected);
  });
});
