import { describe, test, expect } from "vitest";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildCsp, securityHeaders } from "../../lib/security-headers.mjs";

/* Frozen CSP contract (REQS.md). Order-insensitive directive comparison. */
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

type Header = { key: string; value: string };

function directives(csp: string): string[] {
  return csp
    .split(";")
    .map((d) => d.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .sort();
}

function directiveMap(csp: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const d of directives(csp)) {
    const [name, ...sources] = d.split(" ");
    map.set(name, sources);
  }
  return map;
}

function headerValue(list: Header[], key: string): string | undefined {
  return list.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;
}

describe("buildCsp", () => {
  test("production policy equals the frozen contract", () => {
    expect(directives(buildCsp({ dev: false }))).toEqual(directives(CONTRACT));
  });

  test("development adds 'unsafe-eval' to script-src and relaxes frame-ancestors only", () => {
    const prod = directiveMap(buildCsp({ dev: false }));
    const dev = directiveMap(buildCsp({ dev: true }));
    expect(dev.get("script-src")).toContain("'unsafe-eval'");
    expect(prod.get("script-src")).not.toContain("'unsafe-eval'");
    expect([...dev.keys()].sort()).toEqual([...prod.keys()].sort());
    for (const [name, sources] of prod) {
      if (name === "script-src" || name === "frame-ancestors") continue;
      expect(dev.get(name)).toEqual(sources);
    }
    const devScript = dev.get("script-src")!.filter((s) => s !== "'unsafe-eval'");
    expect(devScript).toEqual(prod.get("script-src"));
  });

  test("no directive appears twice", () => {
    for (const dev of [false, true]) {
      const names = buildCsp({ dev })
        .split(";")
        .map((d: string) => d.trim().split(/\s+/)[0])
        .filter(Boolean);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  test("every contract host appears exactly once in its directive", () => {
    const built = directiveMap(buildCsp({ dev: false }));
    for (const [name, sources] of directiveMap(CONTRACT)) {
      const actual = built.get(name);
      expect(actual, name).toBeDefined();
      for (const source of sources) {
        expect(actual!.filter((s) => s === source), `${name} ${source}`).toHaveLength(1);
      }
    }
  });

  test("frame-ancestors is 'none'", () => {
    expect(directiveMap(buildCsp({ dev: false })).get("frame-ancestors")).toEqual(["'none'"]);
  });
});

describe("securityHeaders", () => {
  test("HSTS only in production", () => {
    const prod = securityHeaders({ env: "production" }) as Header[];
    expect(headerValue(prod, "Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains");
    for (const env of ["development", "test", undefined]) {
      expect(headerValue(securityHeaders({ env }), "Strict-Transport-Security")).toBeUndefined();
    }
  });

  test("framing: DENY / 'none' in production, SAMEORIGIN / 'self' otherwise", () => {
    const cases: [string | undefined, string, string][] = [
      ["production", "DENY", "'none'"],
      ["development", "SAMEORIGIN", "'self'"],
    ];
    for (const [env, xfo, ancestors] of cases) {
      const list = securityHeaders({ env }) as Header[];
      expect(headerValue(list, "X-Frame-Options")).toBe(xfo);
      const csp = headerValue(list, "Content-Security-Policy")!;
      expect(directiveMap(csp).get("frame-ancestors")).toEqual([ancestors]);
    }
  });

  test("CSP follows the environment", () => {
    const prod = headerValue(securityHeaders({ env: "production" }), "Content-Security-Policy")!;
    const dev = headerValue(securityHeaders({ env: "development" }), "Content-Security-Policy")!;
    expect(prod).toBe(buildCsp({ dev: false }));
    expect(dev).toBe(buildCsp({ dev: true }));
  });

  test("other hardening headers present, each once", () => {
    const list = securityHeaders({ env: "production" }) as Header[];
    expect(headerValue(list, "X-Content-Type-Options")).toBe("nosniff");
    expect(headerValue(list, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headerValue(list, "Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
    const keys = list.map((h) => h.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("next.config.mjs", () => {
  test("images: no wildcard remote host, qualities unchanged", async () => {
    const href = pathToFileURL(resolve("next.config.mjs")).href + "?t=" + Date.now();
    const config = (await import(/* @vite-ignore */ href)).default;
    const patterns: { hostname?: string }[] = config.images?.remotePatterns ?? [];
    for (const p of patterns) {
      expect(p.hostname ?? "").not.toMatch(/\*/);
    }
    expect(config.images.domains ?? []).toEqual([]);
    expect(config.images.qualities).toEqual([75, 82, 85, 90]);
  });

  test("headers() serves the module's list on /:path*", async () => {
    const href = pathToFileURL(resolve("next.config.mjs")).href + "?t=" + Date.now() + "b";
    const config = (await import(/* @vite-ignore */ href)).default;
    const rules = await config.headers();
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe("/:path*");
    expect(rules[0].headers).toEqual(securityHeaders({ env: process.env.NODE_ENV }));
  });
});
