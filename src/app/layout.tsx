import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { PwaInstallProvider } from "@/components/pwa/install-provider";

export const metadata: Metadata = {
  title: "EvolUSG",
  description: "Plataforma para médicos ultrassonografistas.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "EvolUSG", statusBarStyle: "default" },
  icons: { icon: "/pwa/icon-192.png", apple: "/pwa/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#011b4b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${GeistSans.variable} ${GeistSans.className} antialiased`}><PwaInstallProvider>{children}</PwaInstallProvider></body>
    </html>
  );
}
