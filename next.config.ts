import type { NextConfig } from "next";

// Extra dev origins (e.g. your LAN IP for testing on a phone), comma-separated.
const devOrigins = (process.env.DEV_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins,
};

export default nextConfig;
