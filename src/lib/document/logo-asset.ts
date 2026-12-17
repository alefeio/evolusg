import { readFileSync } from "node:fs";
import path from "node:path";
import { DEMO_LOGO_PATH } from "@/lib/professional/fixtures";

/** PNG local da marca demonstrativa TECH-01 (sem rede, sem APIMG). */
export const DEMO_LOGO_PNG_RELATIVE = "fixtures/demo-professional-mark.png";

const CANDIDATES = [
  // Escopo estático sob src/lib/document/assets para file tracing
  path.join(
    process.cwd(),
    "src",
    "lib",
    "document",
    "assets",
    "demo-professional-mark.png",
  ),
  path.join(
    process.cwd(),
    "public",
    "fixtures",
    "demo-professional-mark.png",
  ),
];

let cached: Buffer | null | undefined;

export function resolveDemoLogoPngPath(): string | null {
  for (const candidate of CANDIDATES) {
    try {
      readFileSync(/* turbopackIgnore: true */ candidate);
      return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

export function readDemoLogoPng(): Buffer | null {
  if (cached !== undefined) {
    return cached;
  }
  const filePath = resolveDemoLogoPngPath();
  if (!filePath) {
    cached = null;
    return null;
  }
  cached = readFileSync(/* turbopackIgnore: true */ filePath);
  return cached;
}

export function isDemoLogoPath(logoUrl: string | undefined): boolean {
  if (!logoUrl) return false;
  return (
    logoUrl === DEMO_LOGO_PATH ||
    logoUrl.endsWith("/fixtures/demo-professional-mark.svg") ||
    logoUrl.endsWith("/fixtures/demo-professional-mark.png")
  );
}

export function isPngBuffer(bytes: Uint8Array): boolean {
  return (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  );
}
