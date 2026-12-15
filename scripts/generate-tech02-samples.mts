import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createDemoDocumentContentByScenario } from "../src/lib/document/content-fixtures.ts";
import { renderDemoDocx } from "../src/lib/document/export-docx.ts";
import { renderDemoPdf } from "../src/lib/document/export-pdf.tsx";
import { paginateDocument } from "../src/lib/document/pagination.ts";
import { createDemoProfessionalProfile } from "../src/lib/professional/fixtures.ts";

const outDir = path.join(process.cwd(), ".local-tech02-qa");
await mkdir(outDir, { recursive: true });

const profile = createDemoProfessionalProfile("tech02-qa", "complete");
const samples = [
  ["short", "short"],
  ["default", "default"],
  ["long", "long"],
  ["accents", "accents"],
] as const;

const report: Array<Record<string, unknown>> = [];

for (const [name, scenario] of samples) {
  const content = createDemoDocumentContentByScenario(scenario);
  const pages = paginateDocument(content, profile).pageCount;
  const pdf = await renderDemoPdf({ profile, content });
  const docx = await renderDemoDocx({ profile, content });
  const pdfName = `evolusg-modelo-${name}.pdf`;
  const docxName = `evolusg-modelo-${name}.docx`;
  await writeFile(path.join(outDir, pdfName), pdf);
  await writeFile(path.join(outDir, docxName), docx);
  report.push({
    name,
    scenario,
    pages,
    pdfBytes: pdf.byteLength,
    docxBytes: docx.byteLength,
    pdfName,
    docxName,
  });
  console.log(`wrote ${pdfName} ${docxName} pages=${pages}`);
}

const canonical = createDemoDocumentContentByScenario("default");
await writeFile(
  path.join(outDir, "evolusg-modelo-demonstrativo.pdf"),
  await renderDemoPdf({ profile, content: canonical }),
);
await writeFile(
  path.join(outDir, "evolusg-modelo-demonstrativo.docx"),
  await renderDemoDocx({ profile, content: canonical }),
);
await writeFile(
  path.join(outDir, "qa-report.json"),
  JSON.stringify(
    { generatedAt: new Date().toISOString(), timezoneNote: "UTC ISO", samples: report },
    null,
    2,
  ),
);
console.log("canonical + qa-report.json ready in", outDir);
