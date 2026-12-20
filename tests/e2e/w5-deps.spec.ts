import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { evidence, shot } from "./_helpers";
import { readLock, checkAllowedNames, checkMajors } from "../../scripts/check-deps.mjs";

/* No server needed: audit + lockfile + manifest checks, rendered as evidence cards. */

const ALLOWED: string[] = JSON.parse(readFileSync("tests/fixtures/allowed-deps.json", "utf8"));

function audit() {
  let out = "";
  try {
    /* shell on Windows: npm is npm.cmd there, which execFile cannot start. */
    out = execFileSync("npm", ["audit", "--omit=dev", "--json"], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      shell: process.platform === "win32",
    });
  } catch (e) {
    out = (e as { stdout?: string }).stdout ?? "";
  }
  return JSON.parse(out) as {
    metadata: { vulnerabilities: Record<string, number> };
    vulnerabilities: Record<string, { severity: string; fixAvailable: unknown }>;
  };
}

test("W5.01 has no high or critical production advisories", async ({ page }, testInfo) => {
  const a = audit();
  const v = a.metadata.vulnerabilities;
  const bad = Object.entries(a.vulnerabilities)
    .filter(([, x]) => x.severity === "high" || x.severity === "critical")
    .map(([n, x]) => `${n} (${x.severity})`);
  const ok = v.high + v.critical === 0;
  await evidence(page, {
    id: "W5.01",
    title: "npm audit --omit=dev",
    ok,
    rows: [
      ["critical", String(v.critical)],
      ["high", String(v.high)],
      ["moderate", String(v.moderate)],
      ["low", String(v.low)],
      ["total", String(v.total)],
      ["high/critical packages", bad.join(", ") || "none"],
    ],
  });
  await shot(page, testInfo);
  expect(v.high + v.critical).toBe(0);
});

test("W5.02 stays on the same majors", async ({ page }, testInfo) => {
  const want: Record<string, number> = { next: 15, react: 19, "react-dom": 19 };
  const checked = checkMajors(readLock("package-lock.json"), want);
  const got = Object.fromEntries(checked.rows.map((r: { name: string; version: string }) => [r.name, r.version]));
  const ok = checked.ok;
  await evidence(page, {
    id: "W5.02",
    title: "Lockfile majors",
    ok,
    rows: Object.entries(want).map(([n, m]) => [n, `${got[n]} (required major ${m})`] as [string, string]),
  });
  await shot(page, testInfo);
  for (const [n, m] of Object.entries(want)) expect(Number(got[n].split(".")[0])).toBe(m);
});

test("W5.03 adds no dependencies", async ({ page }, testInfo) => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  const { now, added, removed, ok } = checkAllowedNames(pkg, ALLOWED);
  await evidence(page, {
    id: "W5.03",
    title: "Dependency names vs c791aec + @playwright/test",
    ok,
    rows: [
      ["allowed (" + ALLOWED.length + ")", ALLOWED.join(", ")],
      ["current (" + now.length + ")", now.join(", ")],
      ["added", added.join(", ") || "none"],
      ["removed", removed.join(", ") || "none"],
    ],
  });
  await shot(page, testInfo);
  expect(now).toEqual(ALLOWED);
});
