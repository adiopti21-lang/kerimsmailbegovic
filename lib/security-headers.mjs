/* Security header policy. Pure functions so the policy can be unit-tested and
   imported from next.config.mjs. */

/** Content-Security-Policy. 'unsafe-eval' is added to script-src only in
    development (React dev tooling needs it). */
export function buildCsp({ dev }) {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(dev ? ["'unsafe-eval'"] : []),
    "https://web3forms.com",
    "https://js.hcaptcha.com",
    "https://*.hcaptcha.com",
  ];
  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline' https://*.hcaptcha.com",
    "img-src 'self' data: blob: https://*.hcaptcha.com",
    "font-src 'self' data:",
    "connect-src 'self' https://api.web3forms.com https://*.hcaptcha.com",
    "frame-src https://*.hcaptcha.com",
    "worker-src 'self' blob:",
    "form-action 'self' https://api.web3forms.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}

/** Response headers for every route. `env` is the NODE_ENV value; anything
    other than "production" is treated as development. */
export function securityHeaders({ env }) {
  const production = env === "production";
  const list = [
    { key: "Content-Security-Policy", value: buildCsp({ dev: !production }) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
  if (production) {
    list.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  }
  return list;
}
