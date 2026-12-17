import { existsSync } from "node:fs";
import path from "node:path";
import { Font } from "@react-pdf/renderer";

let registered = false;

/** Caminhos estaticamente escopados para o file tracing (Next/Vercel). */
function fontCandidates(fileName: "DejaVuSans.ttf" | "DejaVuSans-Bold.ttf"): string[] {
  return [
    path.join(process.cwd(), "src", "lib", "document", "fonts", fileName),
    path.join(process.cwd(), "src/lib/document/fonts", fileName),
  ];
}

function resolveFontFile(
  fileName: "DejaVuSans.ttf" | "DejaVuSans-Bold.ttf",
): string {
  for (const candidate of fontCandidates(fileName)) {
    if (existsSync(/* turbopackIgnore: true */ candidate)) {
      return candidate;
    }
  }
  return fontCandidates(fileName)[0]!;
}

/** Registra DejaVu (Latin completo) uma vez por processo — sem rede em runtime. */
export function ensurePdfFontsRegistered(): void {
  if (registered) {
    return;
  }

  Font.register({
    family: "DejaVuSans",
    fonts: [
      { src: resolveFontFile("DejaVuSans.ttf"), fontWeight: "normal" },
      { src: resolveFontFile("DejaVuSans-Bold.ttf"), fontWeight: "bold" },
    ],
  });
  registered = true;
}

export function getPdfFontPathsForAudit(): { regular: string; bold: string } {
  return {
    regular: resolveFontFile("DejaVuSans.ttf"),
    bold: resolveFontFile("DejaVuSans-Bold.ttf"),
  };
}
