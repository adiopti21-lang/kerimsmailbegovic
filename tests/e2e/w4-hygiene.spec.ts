import { test, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { evidence, shot } from "./_helpers";
import { trackedFiles, trackedJunk, missingVercelIgnores, REQUIRED_VERCELIGNORE } from "../../scripts/check-repo-hygiene.mjs";

/* W4 Repo + upload hygiene: git + filesystem only, no server. */

/** The four files that were tracked and are now removed from the index (kept on disk). */
const UNTRACKED = [
  ".claude/skills/ui-styling/scripts/.coverage",
  ".claude/skills/ui-styling/scripts/tests/coverage-ui.json",
  ".claude/skills/ui-ux-pro-max/scripts/__pycache__/core.cpython-314.pyc",
  ".claude/skills/ui-ux-pro-max/scripts/__pycache__/design_system.cpython-314.pyc",
];

const sh = (cmd: string) => execSync(cmd, { encoding: "utf8" });

test("W4.01 tracks no python caches or coverage files", async ({ page }, testInfo) => {
  const cmd = "git ls-files (whole repo) | trackedJunk";
  let out = "";
  try { out = trackedJunk(trackedFiles(".")).join("\n"); } catch (e) { out = String(e); }
  const ok = out === "";
  await evidence(page, {
    id: "W4.01", title: "git ls-files has no caches / coverage files", ok,
    rows: [["command", cmd], ["output", out || "(empty)"]],
  });
  await shot(page, testInfo);
  expect(out).toBe("");
});

/* The removal used `git rm --cached`, so the developer's local copies were kept.
   A fresh checkout or merge never has them, so "exists on disk" cannot be asserted
   portably. What must hold everywhere: each path is untracked, ignored, and — if a
   local copy exists — still not re-added by git. */
test("W4.02 keeps the untracked files on disk", async ({ page }, testInfo) => {
  const tracked = new Set(sh("git ls-files").split("\n"));
  const rows = UNTRACKED.map((f) => {
    let ignored = true;
    try { sh(`git check-ignore -q ${JSON.stringify(f)}`); } catch { ignored = false; }
    return { f, tracked: tracked.has(f), ignored, onDisk: existsSync(f) };
  });
  const ok = rows.every((r) => !r.tracked && r.ignored);
  await evidence(page, {
    id: "W4.02", title: "removed files are untracked and ignored (local copies, if any, stay out of git)", ok,
    rows: rows.map((r): [string, string] => [r.f, `tracked=${r.tracked} · ignored=${r.ignored} · on disk=${r.onDisk}`]),
  });
  await shot(page, testInfo);
  expect(rows.filter((r) => r.tracked || !r.ignored).map((r) => r.f)).toEqual([]);
});

test("W4.03 ignores them going forward", async ({ page }, testInfo) => {
  const paths = ["x/__pycache__/a.pyc", "x/.coverage", "x/coverage-ui.json"];
  const results = paths.map((p) => {
    const cmd = `git check-ignore -q ${p}`;
    let code = 0;
    try { sh(cmd); } catch (e: any) { code = e.status ?? 1; }
    return { cmd, code };
  });
  const ok = results.every((r) => r.code === 0);
  await evidence(page, {
    id: "W4.03", title: "git check-ignore matches the junk paths", ok,
    rows: results.map((r): [string, string] => [r.cmd, `exit ${r.code} (${r.code === 0 ? "ignored" : "NOT ignored"})`]),
  });
  await shot(page, testInfo);
  expect(results.map((r) => r.code)).toEqual([0, 0, 0]);
});

test("W4.04 excludes local artefacts from Vercel uploads", async ({ page }, testInfo) => {
  const exists = existsSync(".vercelignore");
  const text = exists ? readFileSync(".vercelignore", "utf8") : "";
  const missing = missingVercelIgnores(exists ? text : null, REQUIRED_VERCELIGNORE);
  await evidence(page, {
    id: "W4.04", title: ".vercelignore lists local artefacts", ok: exists && missing.length === 0,
    rows: [["command", "cat .vercelignore"], ["output", exists ? text.trim() : "(file missing)"], ["missing", missing.join(", ") || "(none)"]],
  });
  await shot(page, testInfo);
  expect(exists).toBe(true);
  expect(missing).toEqual([]);
});
