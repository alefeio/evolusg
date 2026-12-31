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
  async headers() {
    // No clinical or authentication response is cacheable at browser/CDN level.
    const privateHeaders = [
      { key: "Cache-Control", value: "private, no-store, no-cache, max-age=0, must-revalidate" },
      { key: "Vercel-CDN-Cache-Control", value: "no-store" },
    ];
    return [
      { source: "/sw.js", headers: [
        { key: "Cache-Control", value: "no-store, max-age=0" },
        { key: "Service-Worker-Allowed", value: "/" },
      ] },
      { source: "/app/:path*", headers: privateHeaders },
      { source: "/api/:path*", headers: privateHeaders },
      ...["/entrar","/cadastro","/verificar-email","/esqueci-senha","/redefinir-senha","/reset-password/:path*"].map(source=>({source,headers:privateHeaders})),
    ];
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
