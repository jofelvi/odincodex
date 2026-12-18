import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {},
  // The clips live only on the server (see src/data/videos.ts): in development, stream them from the site.
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return [{ source: "/videos/:file", destination: "https://odincodex.com/videos/:file" }];
  },
};

export default nextConfig;
