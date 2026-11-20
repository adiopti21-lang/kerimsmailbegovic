import type { Page } from "@playwright/test";

/* Stubs for the Web3Forms endpoint and its captcha client script.
   Nothing here talks to the real services. */

export type Recorded = {
  /** every submit request seen, parsed to a flat field map */
  payloads: Record<string, string>[];
  /** how many times the captcha client script was requested */
  scriptRequests: number;
  /** a captcha script request count that is reset-safe for assertions */
  submitCount: () => number;
};

const CAPTCHA_STUB = `
(function () {
  document.querySelectorAll('.h-captcha[data-captcha="true"]').forEach(function (el) {
    if (el.querySelector('[data-fake-captcha]')) return;
    var box = document.createElement('div');
    box.setAttribute('data-fake-captcha', '');
    box.textContent = 'hCaptcha (test stub): I am human';
    box.style.cssText = 'display:inline-block;margin:8px 0;padding:14px 18px;border:1px solid #94a3b8;background:#f8fafc;color:#0f172a;font:14px system-ui;border-radius:4px;min-width:260px';
    var ta = document.createElement('textarea');
    ta.name = 'h-captcha-response';
    ta.value = '';
    ta.style.display = 'none';
    el.appendChild(box);
    el.appendChild(ta);
  });
  window.__solveCaptcha = function () {
    document.querySelectorAll('textarea[name="h-captcha-response"]').forEach(function (t) { t.value = 'test-token'; });
    var b = document.querySelector('[data-fake-captcha]');
    if (b) b.textContent = 'hCaptcha (test stub): solved';
  };
})();
`;

/** Parses a multipart/form-data or JSON body into a flat string map. */
export function parseBody(body: string | null, contentType: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!body) return out;
  if (contentType.includes("application/json")) {
    for (const [k, v] of Object.entries(JSON.parse(body))) out[k] = String(v);
    return out;
  }
  const m = contentType.match(/boundary=(.+)$/);
  if (!m) return out;
  for (const part of body.split("--" + m[1])) {
    const h = part.match(/name="([^"]*)"(?:; filename="[^"]*")?\r\n(?:[^\r\n]+\r\n)*\r\n([\s\S]*?)\r\n$/);
    if (h) out[h[1]] = h[2];
  }
  return out;
}

export async function installStubs(page: Page): Promise<Recorded> {
  const rec: Recorded = { payloads: [], scriptRequests: 0, submitCount: () => rec.payloads.length };
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };

  await page.route("https://api.web3forms.com/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    rec.payloads.push(parseBody(req.postData(), req.headers()["content-type"] ?? ""));
    await route.fulfill({
      status: 200,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify({ success: true, message: "stub" }),
    });
  });

  await page.route("https://web3forms.com/client/script.js", async (route) => {
    rec.scriptRequests += 1;
    await route.fulfill({ status: 200, contentType: "application/javascript", headers: cors, body: CAPTCHA_STUB });
  });

  return rec;
}
