import { describe, it, expect } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  readLock,
  checkAllowedNames,
  checkMajors,
  resolvedVersions,
  checkMinVersion,
  auditCounts,
} from "../../scripts/check-deps.mjs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const allowed: string[] = JSON.parse(readFileSync("tests/fixtures/allowed-deps.json", "utf8"));
const lock = readLock("package-lock.json");
const MAJORS = { next: 15, react: 19, "react-dom": 19 };

describe("allowed names", () => {
  it("package.json declares exactly the allowed dependency names", () => {
    const r = checkAllowedNames(pkg, allowed);
    expect(r.added).toEqual([]);
    expect(r.removed).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it("flags a name that is not in the allowed list", () => {
    const r = checkAllowedNames({ ...pkg, dependencies: { ...pkg.dependencies, "left-pad": "^1.0.0" } }, allowed);
    expect(r.ok).toBe(false);
    expect(r.added).toEqual(["left-pad"]);
  });

  it("flags an allowed name that went missing", () => {
    const { lenis: _drop, ...rest } = pkg.dependencies;
    const r = checkAllowedNames({ ...pkg, dependencies: rest }, allowed);
    expect(r.ok).toBe(false);
    expect(r.removed).toEqual(["lenis"]);
  });
});

describe("majors", () => {
  it("lockfile keeps next 15, react 19, react-dom 19", () => {
    const r = checkMajors(lock, MAJORS);
    expect(r.ok).toBe(true);
    for (const row of r.rows) expect(row.ok).toBe(true);
  });

  it("flags a wrong major", () => {
    const fake = { packages: { "node_modules/next": { version: "16.0.0" }, "node_modules/react": { version: "19.2.8" }, "node_modules/react-dom": { version: "19.2.8" } } };
    const r = checkMajors(fake, MAJORS);
    expect(r.ok).toBe(false);
    expect(r.rows.find((x: { name: string }) => x.name === "next")?.ok).toBe(false);
  });
});

describe("postcss", () => {
  it("every postcss copy in the lockfile is at least 8.5.23", () => {
    const copies = resolvedVersions(lock, "postcss");
    expect(copies.length).toBeGreaterThan(0);
    expect(checkMinVersion(lock, "postcss", "8.5.23").ok).toBe(true);
  });

  it("resolvedVersions lists nested copies and ignores scoped look-alikes", () => {
    const fake = {
      packages: {
        "node_modules/postcss": { version: "8.5.33" },
        "node_modules/next/node_modules/postcss": { version: "8.4.31" },
        "node_modules/@tailwindcss/postcss": { version: "4.3.3" },
      },
    };
    expect(resolvedVersions(fake, "postcss").sort()).toEqual(["8.4.31", "8.5.33"]);
    const r = checkMinVersion(fake, "postcss", "8.5.23");
    expect(r.ok).toBe(false);
    expect(r.below).toEqual([{ path: "node_modules/next/node_modules/postcss", version: "8.4.31" }]);
  });

  it("compares versions numerically, not as strings", () => {
    const mk = (v: string) => ({ packages: { "node_modules/postcss": { version: v } } });
    expect(checkMinVersion(mk("8.5.100"), "postcss", "8.5.23").ok).toBe(true);
    expect(checkMinVersion(mk("8.5.9"), "postcss", "8.5.23").ok).toBe(false);
    expect(checkMinVersion(mk("9.0.0"), "postcss", "8.5.23").ok).toBe(true);
    expect(checkMinVersion(mk("8.5.23"), "postcss", "8.5.23").ok).toBe(true);
  });
});

describe("auditCounts", () => {
  const sample = JSON.stringify({
    auditReportVersion: 2,
    vulnerabilities: {
      postcss: { name: "postcss", severity: "moderate", fixAvailable: true },
      next: { name: "next", severity: "high", fixAvailable: false },
    },
    metadata: { vulnerabilities: { info: 0, low: 1, moderate: 2, high: 3, critical: 4, total: 10 } },
  });

  it("parses severity counts from npm audit --json", () => {
    const c = auditCounts(sample);
    expect(c).toMatchObject({ low: 1, moderate: 2, high: 3, critical: 4, total: 10 });
    expect(c.blocking).toBe(7);
    expect(c.packages).toEqual(["next (high)"]);
  });

  it("is clean when no high or critical", () => {
    const clean = JSON.stringify({ vulnerabilities: {}, metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } } });
    expect(auditCounts(clean).blocking).toBe(0);
  });
});

describe("CLI", () => {
  function run(root: string) {
    return spawnSync("node", ["scripts/check-deps.mjs", "--root", root], { encoding: "utf8" });
  }
  function fixtureRoot(lockPackages: Record<string, { version: string }>) {
    const dir = mkdtempSync(join(tmpdir(), "u5-deps-"));
    writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
    writeFileSync(join(dir, "package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages: lockPackages }));
    mkdirSync(join(dir, "node_modules"));
    return dir;
  }

  it("exits 1 and names the violation for a lockfile with an old postcss", () => {
    const dir = fixtureRoot({
      "node_modules/next": { version: "15.5.29" },
      "node_modules/react": { version: "19.2.8" },
      "node_modules/react-dom": { version: "19.2.8" },
      "node_modules/next/node_modules/postcss": { version: "8.4.31" },
    });
    try {
      const r = run(dir);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("postcss");
      expect(r.stdout).toContain("8.4.31");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("exits 0 for a compliant lockfile", () => {
    const dir = fixtureRoot({
      "node_modules/next": { version: "15.5.29" },
      "node_modules/react": { version: "19.2.8" },
      "node_modules/react-dom": { version: "19.2.8" },
      "node_modules/postcss": { version: "8.5.33" },
    });
    try {
      expect(run(dir).status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("exits 0 on the repository itself", () => {
    expect(run(".").status).toBe(0);
  });
});

describe("audit gate (slow, AUDIT=1)", () => {
  it.skipIf(!process.env.AUDIT)("npm audit --omit=dev has no high or critical advisories", () => {
    let out = "";
    try {
      out = execFileSync("npm", ["audit", "--omit=dev", "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    } catch (e) {
      out = (e as { stdout?: string }).stdout ?? "";
    }
    const c = auditCounts(out);
    expect(c.high + c.critical).toBe(0);
  }, 120_000);
});
