import { securityHeaders } from "./lib/security-headers.mjs";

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
    /* NODE_ENV is read on every call so dev/prod can be checked without a rebuild. */
    return [{ source: "/:path*", headers: securityHeaders({ env: process.env.NODE_ENV }) }];
  },
};

export default nextConfig;
