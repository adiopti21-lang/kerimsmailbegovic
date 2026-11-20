/* Security header policy. Pure functions so the policy can be unit-tested and
   imported from next.config.mjs. */

const HCAPTCHA = ["https://hcaptcha.com", "https://*.hcaptcha.com"];
const WEB3FORMS_API = "https://api.web3forms.com";

/** Content-Security-Policy as a directive map: name -> source list (an empty
    list means a valueless directive). */
export function cspDirectives({ dev }) {
  return {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      "https://web3forms.com",
      "https://js.hcaptcha.com",
      ...HCAPTCHA,
    ],
    "style-src": ["'self'", "'unsafe-inline'", ...HCAPTCHA],
    "img-src": ["'self'", "data:", "blob:", "https://*.hcaptcha.com"],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", WEB3FORMS_API, ...HCAPTCHA],
    "frame-src": [...HCAPTCHA],
    "worker-src": ["'self'", "blob:"],
    "form-action": ["'self'", WEB3FORMS_API],
    "frame-ancestors": dev ? ["'self'"] : ["'none'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
  };
}

/** Content-Security-Policy string. 'unsafe-eval' is added to script-src only
    in development (React dev tooling needs it). */
export function buildCsp({ dev }) {
  return Object.entries(cspDirectives({ dev }))
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");
}

/** Response headers for every route. `env` is the NODE_ENV value; anything
    other than "production" is treated as development. */
export function securityHeaders({ env }) {
  const production = env === "production";
  const list = [
    { key: "Content-Security-Policy", value: buildCsp({ dev: !production }) },
    { key: "X-Frame-Options", value: production ? "DENY" : "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
  if (production) {
    list.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  }
  return list;
}
