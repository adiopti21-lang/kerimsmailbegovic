import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
const DOCS = ["README-V2-SemifinalVersion.md", "README.md", "CLAUDE.md"] as const;

/* Phrases that described problems which are now fixed. */
const STALE: Array<[problem: string, phrase: string | RegExp]> = [
  ["placeholder form key", "OVDJE_CE_KORISNIK_UBACITI_KLJUC"],
  ["placeholder form key", "je još placeholder"],
  ["hard-coded GDPR Da", 'hardkodira "GDPR saglasnost: Da"'],
  ["hard-coded GDPR Da", "GDPR checkbox se ne šalje"],
  ["missing security headers", /nema security header/i],
  ["missing security headers", /bez security header/i],
  ["memory-only rate limit", "Rate limiti su u memoriji"],
  ["memory-only rate limit", "Rate limiting je u memoriji"],
  ["X-Forwarded-For rate limit", "X-Forwarded-For"],
];

/* What README-V2 must name. */
const REQUIRED = [
  "NEXT_PUBLIC_WEB3FORMS_KEY",
  "NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE",
  "UPSTASH_REDIS_REST_URL",
  "ALLOWED_ORIGINS",
  "docs/SETUP-FORM-CHAT.md",
];

describe.each(DOCS)("%s", (file) => {
  const text = read(file);
  it.each(STALE)("does not present as current: %s (%s)", (_problem, phrase) => {
    if (typeof phrase === "string") expect(text).not.toContain(phrase);
    else expect(text).not.toMatch(phrase);
  });
});

describe("README-V2 names the current setup", () => {
  const text = read(DOCS[0]);
  it.each(REQUIRED)("mentions %s", (s) => {
    expect(text).toContain(s);
  });
});
