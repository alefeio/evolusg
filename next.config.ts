import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Defense-in-depth for Image Optimization (no remote/SVG inputs in this app).
    dangerouslyAllowSVG: false,
    remotePatterns: [],
  },
  // Garante empacotamento das fontes DejaVu e da logomarca PNG na função
  // Node da rota de exportação (Vercel/output file tracing).
  outputFileTracingIncludes: {
    "/api/documentos/modelo/export/[format]": [
      "./src/lib/document/fonts/**/*",
      "./src/lib/document/assets/**/*",
      "./public/fixtures/demo-professional-mark.png",
    ],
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
