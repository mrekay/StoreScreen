import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker imajının sadece gerekli node_modules'ü taşıması için.
  output: "standalone",
  reactStrictMode: true,
};

export default nextConfig;
