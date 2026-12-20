import { describe, test, expect } from "vitest";
import { buildCsp, securityHeaders } from "../../lib/security-headers.mjs";

type Header = { key: string; value: string };

function directiveMap(csp: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const d of csp.split(";").map((s) => s.trim()).filter(Boolean)) {
    const [name, ...sources] = d.split(/\s+/);
    map.set(name, sources);
  }
  return map;
}

const header = (list: Header[], key: string) => list.find((h) => h.key === key)?.value;

describe("X6 hCaptcha hosts in CSP", () => {
  for (const name of ["script-src", "frame-src", "style-src", "connect-src"]) {
    test(`production ${name} has apex and wildcard hCaptcha host exactly once`, () => {
      const sources = directiveMap(buildCsp({ dev: false })).get(name)!;
      expect(sources.filter((s) => s === "https://hcaptcha.com")).toHaveLength(1);
      expect(sources.filter((s) => s === "https://*.hcaptcha.com")).toHaveLength(1);
    });
  }

  test("every other directive is unchanged", () => {
    const m = directiveMap(buildCsp({ dev: false }));
    expect(m.get("default-src")).toEqual(["'self'"]);
    expect(m.get("img-src")).toEqual(["'self'", "data:", "blob:", "https://*.hcaptcha.com"]);
    expect(m.get("font-src")).toEqual(["'self'", "data:"]);
    expect(m.get("worker-src")).toEqual(["'self'", "blob:"]);
    expect(m.get("form-action")).toEqual(["'self'", "https://api.web3forms.com"]);
    expect(m.get("base-uri")).toEqual(["'self'"]);
    expect(m.get("object-src")).toEqual(["'none'"]);
    expect(m.get("script-src")).toEqual(expect.arrayContaining(["'self'", "'unsafe-inline'", "https://web3forms.com", "https://js.hcaptcha.com"]));
    expect(m.get("style-src")).toEqual(expect.arrayContaining(["'self'", "'unsafe-inline'"]));
    expect(m.get("connect-src")).toEqual(expect.arrayContaining(["'self'", "https://api.web3forms.com"]));
  });
});

describe("X5 framing by environment", () => {
  test("production: X-Frame-Options DENY and frame-ancestors 'none'", () => {
    const list = securityHeaders({ env: "production" }) as Header[];
    expect(header(list, "X-Frame-Options")).toBe("DENY");
    expect(directiveMap(header(list, "Content-Security-Policy")!).get("frame-ancestors")).toEqual(["'none'"]);
    expect(directiveMap(buildCsp({ dev: false })).get("frame-ancestors")).toEqual(["'none'"]);
  });

  test("development: X-Frame-Options SAMEORIGIN and frame-ancestors 'self'", () => {
    for (const env of ["development", "test", undefined]) {
      const list = securityHeaders({ env }) as Header[];
      expect(header(list, "X-Frame-Options")).toBe("SAMEORIGIN");
      expect(directiveMap(header(list, "Content-Security-Policy")!).get("frame-ancestors")).toEqual(["'self'"]);
    }
    expect(directiveMap(buildCsp({ dev: true })).get("frame-ancestors")).toEqual(["'self'"]);
  });
});
