import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
const v2 = read("README-V2-SemifinalVersion.md");
const readme = read("README.md");
const claude = read("CLAUDE.md");

describe("docs do not present fixed problems as current", () => {
  it("placeholder form key", () => {
    for (const doc of [v2, readme, claude]) {
      expect(doc).not.toContain("OVDJE_CE_KORISNIK_UBACITI_KLJUC");
      expect(doc).not.toContain("je još placeholder");
    }
  });
  it("hard-coded GDPR Da", () => {
    for (const doc of [v2, readme, claude]) {
      expect(doc).not.toContain('hardkodira "GDPR saglasnost: Da"');
      expect(doc).not.toContain("GDPR checkbox se ne šalje");
    }
  });
  it("missing security headers", () => {
    for (const doc of [v2, readme, claude]) {
      expect(doc).not.toMatch(/nema security header/i);
      expect(doc).not.toMatch(/bez security header/i);
    }
  });
  it("in-memory-only / X-Forwarded-For rate limit", () => {
    for (const doc of [v2, readme, claude]) {
      expect(doc).not.toContain("Rate limiti su u memoriji");
      expect(doc).not.toContain("Rate limiting je u memoriji");
      expect(doc).not.toContain("X-Forwarded-For");
    }
  });
});

describe("README-V2 names the current setup", () => {
  it.each([
    "NEXT_PUBLIC_WEB3FORMS_KEY",
    "NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE",
    "UPSTASH_REDIS_REST_URL",
    "ALLOWED_ORIGINS",
    "docs/SETUP-FORM-CHAT.md",
  ])("mentions %s", (s) => {
    expect(v2).toContain(s);
  });
});
