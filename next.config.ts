import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Admin panel: every page reads the session, so everything renders per request (no Cache Components).
  experimental: {
    // Painting uploads and Lichess CSV imports go through server actions.
    serverActions: { bodySizeLimit: "60mb" },
    proxyClientMaxBodySize: "60mb",
  },
  serverExternalPackages: ["sharp"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

console.log("chess-gallery-admin: Next config loaded");

export default nextConfig;
