// Dependency policy checks. Pure functions below; CLI at the bottom.
//   node scripts/check-deps.mjs [--root <dir>] [--allowed <file>] [--audit]
// Prints a table and exits 1 on any violation.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";

export const MAJORS = { next: 15, react: 19, "react-dom": 19 };
export const MIN_VERSIONS = { postcss: "8.5.23" };

export function readLock(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Declared dependency + devDependency names vs the allowed list. */
export function checkAllowedNames(pkg, allowed) {
  const now = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})].sort();
  const want = [...allowed].sort();
  const added = now.filter((n) => !want.includes(n));
  const removed = want.filter((n) => !now.includes(n));
  return { ok: added.length === 0 && removed.length === 0, now, allowed: want, added, removed };
}

/** Package name of a lockfile `packages` key: text after the last "node_modules/". */
function nameOf(key) {
  const i = key.lastIndexOf("node_modules/");
  return i < 0 ? null : key.slice(i + "node_modules/".length);
}

/** Every resolved copy of `name` in the lockfile, nested ones included. */
export function resolvedVersions(lock, name) {
  return resolvedCopies(lock, name).map((c) => c.version);
}

function resolvedCopies(lock, name) {
  return Object.entries(lock.packages ?? {})
    .filter(([key, v]) => nameOf(key) === name && v.version)
    .map(([path, v]) => ({ path, version: v.version }));
}

const parts = (v) => v.split("-")[0].split(".").map((x) => Number.parseInt(x, 10) || 0);

/** Numeric semver compare: -1, 0, 1. Pre-release tags are ignored. */
export function compareVersions(a, b) {
  const pa = parts(a);
  const pb = parts(b);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** @param {any} lock @param {Record<string, number>} [majors] */
export function checkMajors(lock, majors = MAJORS) {
  const rows = Object.entries(majors).map(([name, major]) => {
    const version = lock.packages?.[`node_modules/${name}`]?.version ?? null;
    return { name, version, major, ok: version !== null && Number.parseInt(version, 10) === major };
  });
  return { ok: rows.every((r) => r.ok), rows };
}

export function checkMinVersion(lock, name, min) {
  const copies = resolvedCopies(lock, name);
  const below = copies.filter((c) => compareVersions(c.version, min) < 0);
  return { ok: copies.length > 0 && below.length === 0, name, min, copies, below };
}

/** Counts from `npm audit --json` text. `blocking` = high + critical. */
export function auditCounts(jsonText) {
  const data = JSON.parse(jsonText);
  const v = data.metadata?.vulnerabilities ?? {};
  const n = (k) => v[k] ?? 0;
  const packages = Object.entries(data.vulnerabilities ?? {})
    .filter(([, x]) => x.severity === "high" || x.severity === "critical")
    .map(([name, x]) => `${name} (${x.severity})`);
  return {
    info: n("info"), low: n("low"), moderate: n("moderate"), high: n("high"), critical: n("critical"),
    total: n("total"), blocking: n("high") + n("critical"), packages,
  };
}

function runAudit(cwd) {
  let out = "";
  try {
    out = execFileSync("npm", ["audit", "--omit=dev", "--json"], { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    out = e.stdout ?? "";
  }
  return auditCounts(out);
}

function cli(argv) {
  const arg = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const here = resolve(process.argv[1], "..", "..");
  const root = resolve(arg("--root") ?? here);
  const allowedPath = resolve(arg("--allowed") ?? join(here, "tests/fixtures/allowed-deps.json"));
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const lock = readLock(join(root, "package-lock.json"));
  const allowed = JSON.parse(readFileSync(allowedPath, "utf8"));

  const rows = [];
  const names = checkAllowedNames(pkg, allowed);
  rows.push(["allowed names", names.ok, `${names.now.length} declared; added: ${names.added.join(", ") || "none"}; removed: ${names.removed.join(", ") || "none"}`]);
  for (const r of checkMajors(lock).rows) rows.push([`major ${r.name}`, r.ok, `${r.version ?? "missing"} (required ${r.major}.x)`]);
  for (const [name, min] of Object.entries(MIN_VERSIONS)) {
    const m = checkMinVersion(lock, name, min);
    rows.push([`min ${name}`, m.ok, `${m.copies.map((c) => c.version).join(", ") || "none"} (>= ${min})${m.below.map((c) => `; below: ${c.path} ${c.version}`).join("")}`]);
  }
  if (argv.includes("--audit")) {
    const a = runAudit(root);
    rows.push(["audit high+critical", a.blocking === 0, `high ${a.high}, critical ${a.critical}${a.packages.length ? `: ${a.packages.join(", ")}` : ""}`]);
  }
  const w = Math.max(...rows.map((r) => r[0].length));
  for (const [label, ok, detail] of rows) console.log(`${ok ? "ok  " : "FAIL"}  ${label.padEnd(w)}  ${detail}`);
  return rows.every((r) => r[1]) ? 0 : 1;
}

// No import.meta here: Playwright loads this file through its CommonJS transform.
if (process.argv[1] && /check-deps\.mjs$/.test(process.argv[1])) process.exit(cli(process.argv.slice(2)));
