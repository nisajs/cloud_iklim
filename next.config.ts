import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // gambar Docker kecil: hanya berkas yang dipakai server
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
