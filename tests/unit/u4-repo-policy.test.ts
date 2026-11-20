import { describe, it, expect } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { trackedJunk, missingIgnoreRules, missingVercelIgnores } from "../../scripts/check-repo-hygiene.mjs";

const SCRIPT = join(process.cwd(), "scripts/check-repo-hygiene.mjs");
const IGNORE_RULES = ["__pycache__/", "*.pyc", ".coverage", "coverage-*.json"];
const VERCEL_RULES = [".messages/", ".dev.log", ".shots/", "scripts/shots/", ".claude/"];

const runCli = (cwd: string) => spawnSync(process.execPath, [SCRIPT], { cwd, encoding: "utf8" });

describe("trackedJunk", () => {
  it("flags python caches, bytecode and coverage files anywhere in the tree", () => {
    const files = [
      "src/__pycache__/x.pyc",
      "a/b/__pycache__/y.cpython-314.pyc",
      "tool.pyc",
      ".coverage",
      "pkg/tests/.coverage",
      "coverage-ui.json",
      ".claude/skills/x/tests/coverage-ui.json",
    ];
    expect(trackedJunk(files).sort()).toEqual([...files].sort());
  });

  it("flags .DS_Store, env files and node_modules at any depth", () => {
    const files = [".DS_Store", "public/.DS_Store", ".env", ".env.local", ".env.int", "apps/x/.env.production", "node_modules/a/index.js", "tools/node_modules/b/c.js"];
    expect(trackedJunk(files).sort()).toEqual([...files].sort());
  });

  it("allows *.example env files", () => {
    expect(trackedJunk([".env.example", ".env.int.example", "apps/x/.env.local.example"])).toEqual([]);
  });

  it("does not flag look-alike paths", () => {
    const ok = ["docs/coverage.md", "coverage.json", "coverage-ui.md", "src/pycache/x.py", "lib/env.ts", "environment.md", "scripts/check-repo-hygiene.mjs", "app/node_modules.md"];
    expect(trackedJunk(ok)).toEqual([]);
  });

  it("returns [] for an empty list and keeps input order", () => {
    expect(trackedJunk([])).toEqual([]);
    expect(trackedJunk(["z/.DS_Store", "ok.ts", "a/.env.local"])).toEqual(["z/.DS_Store", "a/.env.local"]);
  });
});

describe("missingIgnoreRules", () => {
  it("returns nothing when every required rule is present", () => {
    const text = "node_modules\n# python caches / coverage\n__pycache__/\n*.pyc\n.coverage\ncoverage-*.json\n";
    expect(missingIgnoreRules(text, IGNORE_RULES)).toEqual([]);
  });

  it("lists the rules that are absent", () => {
    expect(missingIgnoreRules("__pycache__/\n*.pyc\n", IGNORE_RULES)).toEqual([".coverage", "coverage-*.json"]);
  });

  it("ignores whitespace and CRLF but not comments", () => {
    expect(missingIgnoreRules("  __pycache__/  \r\n*.pyc\r\n# .coverage\r\n", [".coverage", "*.pyc"])).toEqual([".coverage"]);
  });

  it("reports everything for empty text", () => {
    expect(missingIgnoreRules("", IGNORE_RULES)).toEqual(IGNORE_RULES);
  });
});

describe("missingVercelIgnores", () => {
  it("returns nothing when every entry is present", () => {
    expect(missingVercelIgnores(`${VERCEL_RULES.join("\n")}\nreport/\n`, VERCEL_RULES)).toEqual([]);
  });

  it("lists the entries that are absent", () => {
    expect(missingVercelIgnores(".messages/\n.dev.log\n", VERCEL_RULES)).toEqual([".shots/", "scripts/shots/", ".claude/"]);
  });

  it("matches whole lines only, not substrings", () => {
    expect(missingVercelIgnores("my.claude/\nfoo.dev.log\n", [".claude/", ".dev.log"])).toEqual([".claude/", ".dev.log"]);
  });

  it("treats a missing file (null) as everything missing", () => {
    expect(missingVercelIgnores(null, VERCEL_RULES)).toEqual(VERCEL_RULES);
  });
});

describe("this repository", () => {
  it("tracks no cache / coverage / env / node_modules file anywhere", () => {
    const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
    expect(trackedJunk(files)).toEqual([]);
  });

  it("has the required .gitignore rules and .vercelignore entries", () => {
    expect(missingIgnoreRules(readFileSync(".gitignore", "utf8"), IGNORE_RULES)).toEqual([]);
    expect(missingVercelIgnores(readFileSync(".vercelignore", "utf8"), VERCEL_RULES)).toEqual([]);
  });

  it("CLI exits 0 and prints an ok table", () => {
    const r = runCli(process.cwd());
    expect(r.stdout).toContain("ok");
    expect(r.stdout).not.toContain("FAIL");
    expect(r.status).toBe(0);
  });
});

describe("CLI in a temp git repo", () => {
  const git = (cwd: string, ...args: string[]) =>
    execFileSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], { cwd, encoding: "utf8" });
  const mkRepo = () => {
    const dir = mkdtempSync(join(tmpdir(), "hygiene-"));
    git(dir, "init", "-q");
    writeFileSync(join(dir, ".gitignore"), "__pycache__/\n*.pyc\n.coverage\ncoverage-*.json\n");
    writeFileSync(join(dir, ".vercelignore"), `${VERCEL_RULES.join("\n")}\n`);
    return dir;
  };

  it("exits 1 and lists the file when a .pyc is tracked outside .claude/", () => {
    const dir = mkRepo();
    try {
      mkdirSync(join(dir, "src/lib"), { recursive: true });
      writeFileSync(join(dir, "src/lib/mod.pyc"), "x");
      git(dir, "add", "-f", ".");
      git(dir, "commit", "-q", "-m", "init");
      const r = runCli(dir);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("FAIL");
      expect(r.stdout).toContain("src/lib/mod.pyc");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("exits 0 in a clean temp repo", () => {
    const dir = mkRepo();
    try {
      git(dir, "add", ".");
      git(dir, "commit", "-q", "-m", "init");
      const r = runCli(dir);
      expect(r.stdout).not.toContain("FAIL");
      expect(r.status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("exits 1 when .vercelignore is missing an entry", () => {
    const dir = mkRepo();
    try {
      writeFileSync(join(dir, ".vercelignore"), ".messages/\n");
      git(dir, "add", ".");
      git(dir, "commit", "-q", "-m", "init");
      const r = runCli(dir);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain(".claude/");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
