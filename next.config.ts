import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The Assignment 4 version that participants tested (branch v1-basepath, built with basePath /v1)
  // runs as its own Vercel project. /v1 on this site is passed through to it.
  async rewrites() {
    const v1 = "https://comp3008-travel-planner-v1.vercel.app";
    return [
      { source: "/v1", destination: `${v1}/v1` },
      { source: "/v1/:path*", destination: `${v1}/v1/:path*` },
    ];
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
