import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import type { Page, TestInfo } from "@playwright/test";

/* ---------- server ---------- */

/** Next's CLI entry, run with the current node (works on Windows too). */
export const NEXT_BIN = "node_modules/next/dist/bin/next";
/** Shell command for `next build`, quoted for paths with spaces. */
export const NEXT_BUILD_CMD = `"${process.execPath}" ${NEXT_BIN} build`;

export type NextServer = { url: string; stop: () => Promise<void>; logs: () => string };

/** Starts `next start` on `port` with extra env. Uses the build in NEXT_DIST_DIR (default .next). */
export async function startNext(port: number, env: Record<string, string | undefined> = {}): Promise<NextServer> {
  let out = "";
  /* node + Next's JS entry, not node_modules/.bin/next: the .bin shim is a
     shell script on Unix and a .cmd on Windows, and spawn() without a shell
     cannot start the .cmd. This form runs the same on both. */
  const proc: ChildProcess = spawn(process.execPath, [NEXT_BIN, "start", "-p", String(port)], {
    env: { ...process.env, NODE_ENV: "production", ...env } as NodeJS.ProcessEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });
  proc.stdout?.on("data", (d) => (out += d));
  proc.stderr?.on("data", (d) => (out += d));
  const url = `http://127.0.0.1:${port}`;
  const t0 = Date.now();
  for (;;) {
    try {
      const r = await fetch(url + "/", { redirect: "manual" });
      if (r.status > 0) break;
    } catch {}
    if (Date.now() - t0 > 30_000) { proc.kill("SIGKILL"); throw new Error(`next start :${port} did not come up\n${out}`); }
    await new Promise((r) => setTimeout(r, 250));
  }
  return {
    url,
    logs: () => out,
    stop: () => new Promise<void>((res) => { proc.once("exit", () => res()); proc.kill("SIGTERM"); setTimeout(() => { proc.kill("SIGKILL"); res(); }, 3000); }),
  };
}

/* ---------- screenshots ---------- */

/** Req id from a test title: "W2.03 rejects a foreign origin" -> "W2.03". */
export function reqId(testInfo: TestInfo): string {
  const m = testInfo.title.match(/^(W\d\.\d{2}|I\d\.\d{2}|ROOT\.\d{2})\b/);
  if (!m) throw new Error(`test title must start with a req id like W1.01: "${testInfo.title}"`);
  return m[1];
}

/** Saves report/shots/<reqId>[-<suffix>].png and attaches it to the test. One per test minimum. */
export async function shot(page: Page, testInfo: TestInfo, suffix = ""): Promise<string> {
  mkdirSync("report/shots", { recursive: true });
  const path = `report/shots/${reqId(testInfo)}${suffix ? "-" + suffix : ""}.png`;
  await page.screenshot({ path, fullPage: false });
  await testInfo.attach(suffix || "evidence", { path, contentType: "image/png" });
  return path;
}

/** Outlines the element under test (green = expected, red = defect) with a label tag. */
export async function mark(page: Page, selector: string, label: string, ok = true): Promise<void> {
  await page.evaluate(({ selector, label, ok }) => {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    const c = ok ? "#16a34a" : "#dc2626";
    const box = document.createElement("div");
    box.setAttribute("data-test-mark", "");
    Object.assign(box.style, {
      position: "fixed", left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px`,
      border: `3px solid ${c}`, borderRadius: "6px", zIndex: "2147483647", pointerEvents: "none",
    });
    const tag = document.createElement("div");
    tag.textContent = label;
    Object.assign(tag.style, {
      position: "absolute", left: "-3px", top: "-26px", background: c, color: "#fff", font: "600 12px/1 system-ui",
      padding: "5px 8px", borderRadius: "4px", whiteSpace: "nowrap",
    });
    box.appendChild(tag);
    document.body.appendChild(box);
  }, { selector, label, ok });
}

/** For non-visual checks (headers, API, git, npm): renders an evidence card in the page to screenshot. */
export async function evidence(
  page: Page,
  card: { id: string; title: string; rows: [string, string][]; ok: boolean; note?: string },
): Promise<void> {
  const esc = (s: string) => s.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch]!));
  const rows = card.rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td><code>${esc(v)}</code></td></tr>`).join("");
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{font:14px/1.5 system-ui;margin:0;padding:32px;background:#f6f7f9;color:#0f172a}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:24px;max-width:1150px}
    h1{font-size:18px;margin:0 0 4px} .id{font:600 12px ui-monospace,monospace;color:#475569}
    .v{display:inline-block;margin:10px 0 16px;padding:3px 10px;border-radius:999px;color:#fff;font-weight:600;background:${card.ok ? "#16a34a" : "#dc2626"}}
    table{border-collapse:collapse;width:100%} th{text-align:left;width:260px;vertical-align:top;color:#475569;font-weight:500;padding:6px 12px 6px 0}
    td{padding:6px 0;border-top:1px solid #f1f5f9} code{white-space:pre-wrap;word-break:break-all;font-size:12.5px}
    .note{color:#475569;margin-top:12px}
  </style><div class="card"><div class="id">${esc(card.id)}</div><h1>${esc(card.title)}</h1>
  <div class="v">${card.ok ? "PASS" : "FAIL"}</div><table>${rows}</table>${card.note ? `<div class="note">${esc(card.note)}</div>` : ""}</div>`);
}
