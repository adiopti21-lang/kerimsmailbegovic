import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { evidence, shot } from "./_helpers";

/* No server needed: audit + lockfile + manifest checks, rendered as evidence cards. */

const BASE_DEPS = ["@react-three/fiber", "lenis", "lucide-react", "motion", "next", "react", "react-dom", "three"];
const BASE_DEV = [
  "@tailwindcss/postcss", "@types/node", "@types/react", "@types/react-dom", "@types/three",
  "playwright-core", "tailwindcss", "typescript",
];
const ALLOWED = [...BASE_DEPS, ...BASE_DEV, "@playwright/test", "vitest", "jsdom", "@testing-library/react", "@testing-library/dom", "@testing-library/user-event", "@vitejs/plugin-react", "vite"].sort();

function audit() {
  let out = "";
  try {
    out = execFileSync("npm", ["audit", "--omit=dev", "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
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
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8")).packages as Record<string, { version: string }>;
  const want: Record<string, number> = { next: 15, react: 19, "react-dom": 19 };
  const got = Object.fromEntries(Object.keys(want).map((n) => [n, lock[`node_modules/${n}`].version]));
  const ok = Object.entries(want).every(([n, m]) => Number(got[n].split(".")[0]) === m);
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
  const now = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})].sort();
  const added = now.filter((n) => !ALLOWED.includes(n));
  const removed = ALLOWED.filter((n) => !now.includes(n));
  const ok = added.length === 0 && removed.length === 0;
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
