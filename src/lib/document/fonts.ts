import path from "node:path";
import { Font } from "@react-pdf/renderer";

let registered = false;

/** Registra DejaVu (Latin completo) uma vez por processo — sem rede em runtime. */
export function ensurePdfFontsRegistered(): void {
  if (registered) {
    return;
  }

  const dir = path.join(process.cwd(), "src", "lib", "document", "fonts");
  Font.register({
    family: "DejaVuSans",
    fonts: [
      { src: path.join(dir, "DejaVuSans.ttf"), fontWeight: "normal" },
      { src: path.join(dir, "DejaVuSans-Bold.ttf"), fontWeight: "bold" },
    ],
  });
  registered = true;
}
