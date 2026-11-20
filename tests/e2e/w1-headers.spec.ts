import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { startNext, evidence, shot, type NextServer } from "./_helpers";

/* W1 Security headers + image hosts (REQS.md, "Frozen CSP contract"). */

const CONTRACT = `
default-src 'self';
script-src 'self' 'unsafe-inline' https://web3forms.com https://js.hcaptcha.com https://hcaptcha.com https://*.hcaptcha.com;
style-src 'self' 'unsafe-inline' https://hcaptcha.com https://*.hcaptcha.com;
img-src 'self' data: blob: https://*.hcaptcha.com;
font-src 'self' data:;
connect-src 'self' https://api.web3forms.com https://hcaptcha.com https://*.hcaptcha.com;
frame-src https://hcaptcha.com https://*.hcaptcha.com;
worker-src 'self' blob:;
form-action 'self' https://api.web3forms.com;
frame-ancestors 'none'; base-uri 'self'; object-src 'none'
`;

/** Whitespace-normalised directives, order ignored. */
function directives(csp: string): string[] {
  return csp
    .split(";")
    .map((d) => d.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .sort();
}

let server: NextServer;
test.beforeAll(async () => { server = await startNext(3201); });
test.afterAll(async () => { await server?.stop(); });

async function head(path: string) {
  const r = await fetch(server.url + path, { redirect: "manual" });
  return r;
}

async function loadConfig() {
  const href = pathToFileURL(resolve("next.config.mjs")).href + "?t=" + Date.now() + Math.random();
  return (await import(href)).default as {
    headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]>;
    images?: { remotePatterns?: { hostname?: string }[]; qualities?: number[] };
  };
}

test("W1.01 sets CSP equal to the contract on /", async ({ page }, testInfo) => {
  const r = await head("/");
  const csp = r.headers.get("content-security-policy") ?? "";
  expect(csp, "content-security-policy header present").not.toBe("");
  expect(directives(csp)).toEqual(directives(CONTRACT));
  await evidence(page, {
    id: "W1.01", title: "CSP on GET / equals the frozen contract", ok: true,
    rows: [["status", String(r.status)], ["content-security-policy", csp]],
  });
  await shot(page, testInfo);

  const violations: string[] = [];
  page.on("console", (m) => { if (/content security policy|refused to/i.test(m.text())) violations.push(m.text()); });
  page.on("pageerror", (e) => { if (/content security policy/i.test(e.message)) violations.push(e.message); });
  await page.goto(server.url + "/", { waitUntil: "networkidle" });
  expect(violations, "no CSP violations while loading /").toEqual([]);
  await shot(page, testInfo, "page");
});

test("W1.02 sets CSP on /hvala and on /api/chat", async ({ page }, testInfo) => {
  const rows: [string, string][] = [];
  for (const p of ["/hvala", "/api/chat"]) {
    const r = await head(p);
    const csp = r.headers.get("content-security-policy") ?? "";
    expect(csp, `${p} has CSP`).not.toBe("");
    expect(directives(csp)).toEqual(directives(CONTRACT));
    rows.push([`${p} status`, String(r.status)], [`${p} content-security-policy`, csp]);
  }
  await evidence(page, { id: "W1.02", title: "CSP present on /hvala and /api/chat", ok: true, rows });
  await shot(page, testInfo);
});

test("W1.03 denies framing", async ({ page }, testInfo) => {
  const r = await head("/");
  const xfo = r.headers.get("x-frame-options");
  const csp = r.headers.get("content-security-policy") ?? "";
  expect(xfo).toBe("DENY");
  expect(csp).toContain("frame-ancestors 'none'");
  await evidence(page, {
    id: "W1.03", title: "Framing denied", ok: true,
    rows: [["x-frame-options", xfo ?? ""], ["CSP frame-ancestors", csp.match(/frame-ancestors[^;]*/)?.[0] ?? ""]],
  });
  await shot(page, testInfo);
});

test("W1.04 sets referrer and nosniff", async ({ page }, testInfo) => {
  const r = await head("/");
  const rp = r.headers.get("referrer-policy");
  const nosniff = r.headers.get("x-content-type-options");
  expect(rp).toBe("strict-origin-when-cross-origin");
  expect(nosniff).toBe("nosniff");
  await evidence(page, {
    id: "W1.04", title: "Referrer policy and nosniff", ok: true,
    rows: [["referrer-policy", rp ?? ""], ["x-content-type-options", nosniff ?? ""]],
  });
  await shot(page, testInfo);
});

test("W1.05 sets HSTS in production", async ({ page }, testInfo) => {
  const r = await head("/");
  const hsts = r.headers.get("strict-transport-security");
  expect(hsts).toBe("max-age=63072000; includeSubDomains");
  await evidence(page, {
    id: "W1.05", title: "HSTS on next start (production)", ok: true,
    rows: [["strict-transport-security", hsts ?? ""]],
  });
  await shot(page, testInfo);
});

test("W1.06 sets permissions policy", async ({ page }, testInfo) => {
  const r = await head("/");
  const pp = r.headers.get("permissions-policy");
  expect(pp).toBe("camera=(), microphone=(), geolocation=()");
  await evidence(page, {
    id: "W1.06", title: "Permissions-Policy", ok: true,
    rows: [["permissions-policy", pp ?? ""]],
  });
  await shot(page, testInfo);
});

test("W1.07 adds unsafe-eval only in development", async ({ page }, testInfo) => {
  const prev = process.env.NODE_ENV;
  const scriptSrc: Record<string, string> = {};
  const hsts: Record<string, string> = {};
  try {
    for (const mode of ["development", "production"]) {
      (process.env as Record<string, string | undefined>).NODE_ENV = mode;
      const cfg = await loadConfig();
      const groups = await cfg.headers();
      const all = groups.flatMap((g) => g.headers);
      const csp = all.find((h) => h.key.toLowerCase() === "content-security-policy")?.value ?? "";
      expect(csp, `${mode}: CSP defined by headers()`).not.toBe("");
      scriptSrc[mode] = csp.match(/script-src[^;]*/)?.[0] ?? "";
      hsts[mode] = all.find((h) => h.key.toLowerCase() === "strict-transport-security")?.value ?? "(absent)";
    }
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prev;
  }
  expect(scriptSrc.development).toContain("'unsafe-eval'");
  expect(scriptSrc.production).not.toContain("'unsafe-eval'");
  expect(hsts.development).toBe("(absent)");
  await evidence(page, {
    id: "W1.07", title: "'unsafe-eval' only in development", ok: true,
    rows: [
      ["development script-src", scriptSrc.development],
      ["production script-src", scriptSrc.production],
      ["development HSTS", hsts.development],
      ["production HSTS", hsts.production],
    ],
  });
  await shot(page, testInfo);
});

test("W1.08 no wildcard remote image host", async ({ page }, testInfo) => {
  const cfg = await loadConfig();
  const patterns = cfg.images?.remotePatterns ?? [];
  const hosts = patterns.map((p) => p.hostname ?? "");
  expect(hosts.filter((h) => h === "**" || h === "*")).toEqual([]);
  expect(cfg.images?.qualities).toEqual([75, 82, 85, 90]);
  await evidence(page, {
    id: "W1.08", title: "No wildcard remote image host; qualities kept", ok: true,
    rows: [["images.remotePatterns hostnames", JSON.stringify(hosts)], ["images.qualities", JSON.stringify(cfg.images?.qualities)]],
  });
  await shot(page, testInfo);
});

test("W1.09 optimizer refuses a foreign host", async ({ page }, testInfo) => {
  const u = "/_next/image?url=https%3A%2F%2Fexample.com%2Fa.png&w=64&q=75";
  const r = await head(u);
  expect(r.status).toBe(400);
  await evidence(page, {
    id: "W1.09", title: "Image optimizer refuses https://example.com/a.png", ok: true,
    rows: [["GET", u], ["status", String(r.status)]],
  });
  await shot(page, testInfo);
});
