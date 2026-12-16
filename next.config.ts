import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Defense-in-depth for Image Optimization (no remote/SVG inputs in this app).
    dangerouslyAllowSVG: false,
    remotePatterns: [],
  },
  async rewrites() {
    return [
      {
        source: "/reset-password/:token",
        destination: "/api/auth/reset-password/:token",
      },
    ];
  },
};

export default nextConfig;
