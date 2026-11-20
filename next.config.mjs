/* Content-Security-Policy. 'unsafe-eval' is added to script-src only outside
   production (React dev tooling needs it). Read NODE_ENV on every call so the
   dev/prod difference can be checked without a rebuild. */
function buildCsp() {
  const dev = process.env.NODE_ENV !== "production";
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

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  /* Test builds of other variants (e.g. no form key) go to their own dir. */
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    /* All images are served from /public; no remote hosts are allowed. */
    /* Declared explicitly: Next 16 requires any non-default quality used by
       next/image to be listed here, and the hero backdrop uses 85. */
    qualities: [75, 82, 85, 90],
  },
  async headers() {
    const list = [
      { key: "Content-Security-Policy", value: buildCsp() },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    if (process.env.NODE_ENV === "production") {
      list.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
    }
    return [{ source: "/:path*", headers: list }];
  },
};

export default nextConfig;
