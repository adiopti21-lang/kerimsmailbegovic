/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    /* Declared explicitly: Next 16 requires any non-default quality used by
       next/image to be listed here, and the hero backdrop uses 85. */
    qualities: [75, 82, 85, 90],
  },
};

export default nextConfig;
