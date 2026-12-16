#!/usr/bin/env node
/* Builds one self-contained HTML report from Playwright's JSON results and the
   screenshots in report/shots/. Usage: node tests/build-report.mjs [version] */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";

const version = process.argv[2] || "1";
const results = JSON.parse(readFileSync("report/results.json", "utf8"));
const shots = existsSync("report/shots") ? readdirSync("report/shots").filter((f) => f.endsWith(".png")).sort() : [];

const AREAS = {
  W1: "Security headers + image hosts",
  W2: "Chat API guards + shared rate limit",
  W3: "Form key, consent, captcha",
  W4: "Repo + upload hygiene",
  W5: "Dependency advisories",
  W6: "Intro separator leftovers",
};

const tests = [];
(function walk(suite) {
  for (const s of suite.suites || []) walk(s);
  for (const spec of suite.specs || []) {
    const m = spec.title.match(/^(W\d)\.(\d{2})\s+(.*)$/);
    if (!m) continue;
    const r = spec.tests?.[0]?.results?.at(-1) || {};
    tests.push({
      id: `${m[1]}.${m[2]}`, area: m[1], name: m[3],
      status: r.status || "skipped", ms: r.duration || 0,
      error: (r.error?.message || "").replace(/\u001b\[[0-9;]*m/g, "").slice(0, 1200),
    });
  }
})(results);
tests.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const img = (f) => `data:image/png;base64,${readFileSync(`report/shots/${f}`).toString("base64")}`;
const now = new Date();
const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;

const byArea = Object.keys(AREAS).map((a) => {
  const t = tests.filter((x) => x.area === a);
  return { a, name: AREAS[a], total: t.length, pass: t.filter((x) => x.status === "passed").length, t };
});
const totPass = tests.filter((t) => t.status === "passed").length;

const diagram = `
<div class="dia">
  <div class="root">Site hardening · ${totPass}/${tests.length} checks pass</div>
  <div class="stem"></div>
  <div class="kids">${byArea.map((g) => `
    <a class="kid ${g.total && g.pass === g.total ? "ok" : g.total ? "bad" : "none"}" href="#${g.a}">
      <b>${g.a}</b><span>${esc(g.name)}</span><em>${g.pass}/${g.total}</em></a>`).join("")}
  </div>
</div>`;

const cards = byArea.map((g) => `
<section id="${g.a}">
  <h2>${g.a} · ${esc(g.name)} <small>${g.pass}/${g.total}</small></h2>
  ${g.t.map((t) => {
    const mine = shots.filter((f) => f === `${t.id}.png` || f.startsWith(`${t.id}-`));
    return `<article class="card ${t.status === "passed" ? "ok" : "bad"}">
      <header><code>${t.id}</code><span class="nm">${esc(t.name)}</span>
        <span class="st">${t.status === "passed" ? "PASS" : esc(t.status.toUpperCase())}</span><span class="ms">${(t.ms / 1000).toFixed(1)} s</span></header>
      ${mine.map((f) => `<figure><img loading="lazy" src="${img(f)}" alt="${esc(t.id)}"><figcaption>${esc(f.replace(/\.png$/, ""))}</figcaption></figure>`).join("") || `<p class="miss">no screenshot</p>`}
      ${t.error ? `<pre class="err">${esc(t.error)}</pre>` : ""}
    </article>`;
  }).join("")}
</section>`).join("");

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>kerimsmailbegovic · hardening report v${version} — every requirement screenshotted</title>
<style>
:root{--bg:#f6f7f9;--fg:#0f172a;--mut:#64748b;--card:#fff;--line:#e2e8f0;--ok:#16a34a;--bad:#dc2626;--acc:#1e3a8a}
@media (prefers-color-scheme:dark){:root{--bg:#0b1020;--fg:#e2e8f0;--mut:#94a3b8;--card:#111827;--line:#1f2937;--acc:#93c5fd}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,-apple-system,sans-serif}
main{max-width:1240px;margin:0 auto;padding:24px 16px 80px}
.badge{position:fixed;top:12px;right:16px;background:var(--acc);color:var(--bg);font:600 12px ui-monospace,monospace;padding:5px 10px;border-radius:6px;z-index:9}
h1{font-size:24px;margin:8px 0 4px}h1 .v{font:600 12px ui-monospace,monospace;background:var(--acc);color:var(--bg);padding:3px 8px;border-radius:5px;vertical-align:middle;margin-left:8px}
.sub{color:var(--mut);margin:0 0 20px}
.dia{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:28px}
.root{margin:0 auto;width:max-content;max-width:100%;border:2px solid var(--acc);border-radius:8px;padding:8px 16px;font-weight:600}
.stem{width:2px;height:18px;background:var(--line);margin:0 auto}
.kids{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;border-top:2px solid var(--line);padding-top:14px}
.kid{display:flex;flex-direction:column;gap:2px;border:2px solid var(--line);border-radius:8px;padding:10px;color:inherit;text-decoration:none}
.kid.ok{border-color:var(--ok)}.kid.bad{border-color:var(--bad)}.kid span{font-size:13px;color:var(--mut)}.kid em{font-style:normal;font-weight:600}
section{margin-top:36px}h2{font-size:19px;border-bottom:1px solid var(--line);padding-bottom:6px}h2 small{color:var(--mut);font-weight:500}
.card{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--ok);border-radius:10px;padding:14px;margin:14px 0}
.card.bad{border-left-color:var(--bad)}
.card header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px}
.card code{font-weight:700}.nm{flex:1;min-width:200px}.st{font-weight:700;color:var(--ok)}.card.bad .st{color:var(--bad)}.ms{color:var(--mut);font-size:13px}
figure{margin:8px 0}img{width:100%;height:auto;border:1px solid var(--line);border-radius:6px;display:block}
figcaption{font:12px ui-monospace,monospace;color:var(--mut);margin-top:4px}
.err{background:rgba(220,38,38,.08);color:var(--bad);padding:10px;border-radius:6px;white-space:pre-wrap;font-size:12.5px;overflow:auto}
.miss{color:var(--bad)}
</style></head><body>
<div class="badge">v${version} · ${stamp}</div>
<main>
<h1>Site hardening — test report<span class="v">v${version}</span></h1>
<p class="sub">kerimsmailbegovic.ba · branch sec-hardening-v2 · ${totPass} of ${tests.length} checks pass · headless Chromium, local build with stubbed Slack / Upstash / Web3Forms</p>
${diagram}
${cards}
</main></body></html>`;

const out = `report/hardening-report-v${version}.html`;
writeFileSync(out, html);
console.log(`${out}  ${tests.length} tests  ${totPass} pass  ${shots.length} shots  ${(html.length / 1e6).toFixed(1)} MB`);
