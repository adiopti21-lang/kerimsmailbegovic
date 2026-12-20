// Repository hygiene checks. Pure functions below; CLI at the bottom.
//   node scripts/check-repo-hygiene.mjs [--root <dir>]
// Lists tracked junk (git ls-files, whole repo), then checks .gitignore and
// .vercelignore. Prints a table and exits 1 on any violation.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";

export const REQUIRED_GITIGNORE = ["__pycache__/", "*.pyc", ".coverage", "coverage-*.json"];
export const REQUIRED_VERCELIGNORE = [".messages/", ".dev.log", ".shots/", "scripts/shots/", ".claude/"];

/** True when a repo-relative path is a file that must never be tracked. */
function isJunk(path) {
  const parts = path.split("/");
  const base = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  if (dirs.includes("__pycache__") || dirs.includes("node_modules")) return true;
  if (base.endsWith(".pyc") || base === ".coverage" || base === ".DS_Store") return true;
  if (/^coverage-.*\.json$/.test(base)) return true;
  if (base === ".env" || base.startsWith(".env.")) return !base.endsWith(".example");
  return false;
}

/** The subset of `files` that is junk: caches, bytecode, coverage, .DS_Store, env files (not *.example), node_modules. */
export function trackedJunk(files) {
  return files.filter(isJunk);
}

/** Non-empty, non-comment, trimmed lines of an ignore file. */
function ruleLines(text) {
  return (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));
}

/** Required .gitignore rules that are not present as a whole line. */
export function missingIgnoreRules(gitignoreText, required) {
  const have = new Set(ruleLines(gitignoreText));
  return required.filter((r) => !have.has(r));
}

/** Required .vercelignore entries that are not present as a whole line (null text = file missing). */
export function missingVercelIgnores(text, required) {
  const have = new Set(ruleLines(text));
  return required.filter((r) => !have.has(r));
}

/** Every file in the git index of the repo at `root`. */
export function trackedFiles(root) {
  const out = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return out.split("\0").filter(Boolean);
}

const readIfExists = (path) => (existsSync(path) ? readFileSync(path, "utf8") : null);

/** Run all checks against the repo at `root`; returns rows of [label, ok, detail]. */
export function checkRepo(root) {
  const junk = trackedJunk(trackedFiles(root));
  const ig = missingIgnoreRules(readIfExists(join(root, ".gitignore")) ?? "", REQUIRED_GITIGNORE);
  const vercel = readIfExists(join(root, ".vercelignore"));
  const vi = missingVercelIgnores(vercel, REQUIRED_VERCELIGNORE);
  return [
    ["tracked junk", junk.length === 0, junk.length ? `${junk.length}: ${junk.join(", ")}` : "none"],
    [".gitignore rules", ig.length === 0, ig.length ? `missing: ${ig.join(", ")}` : `${REQUIRED_GITIGNORE.length} present`],
    [".vercelignore entries", vi.length === 0, vi.length ? `missing: ${vi.join(", ")}${vercel === null ? " (file missing)" : ""}` : `${REQUIRED_VERCELIGNORE.length} present`],
  ];
}

function cli(argv) {
  const i = argv.indexOf("--root");
  const root = resolve(i >= 0 ? argv[i + 1] : process.cwd());
  const rows = checkRepo(root);
  const w = Math.max(...rows.map((r) => r[0].length));
  for (const [label, ok, detail] of rows) console.log(`${ok ? "ok  " : "FAIL"}  ${label.padEnd(w)}  ${detail}`);
  return rows.every((r) => r[1]) ? 0 : 1;
}

// No import.meta here: Playwright loads this file through its CommonJS transform.
if (process.argv[1] && /check-repo-hygiene\.mjs$/.test(process.argv[1])) process.exit(cli(process.argv.slice(2)));
