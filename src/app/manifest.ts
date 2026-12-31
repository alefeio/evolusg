import type { MetadataRoute } from "next";

// A stable manifest identity, independent of deployment and user accounts.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "EvolUSG",
    short_name: "EvolUSG",
    description: "Plataforma de apoio à documentação ultrassonográfica.",
    lang: "pt-BR",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f6fafd",
    theme_color: "#011b4b",
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
