/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  /* Test builds of other variants (e.g. no form key) go to their own dir. */
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    /* Declared explicitly: Next 16 requires any non-default quality used by
       next/image to be listed here, and the hero backdrop uses 85. */
    qualities: [75, 82, 85, 90],
  },
};

export default nextConfig;
