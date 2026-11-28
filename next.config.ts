import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Served at /v1 on the live site (the v2 project rewrites /v1 here). Deployment-only change.
  basePath: "/v1",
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
