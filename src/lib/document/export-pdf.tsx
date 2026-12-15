import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import { A4 } from "@/components/document/document-styles";
import { ensurePdfFontsRegistered } from "@/lib/document/fonts";
import {
  groupPageBlocks,
  paginateDocument,
  type PaginatedDocument,
} from "@/lib/document/pagination";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { initialsFromName } from "@/lib/professional/normalize";
import { DEMO_BANNER, type ProfessionalProfile } from "@/lib/professional/types";

const styles = StyleSheet.create({
  page: {
    paddingTop: `${A4.marginMm}mm`,
    paddingBottom: `${A4.marginMm + 8}mm`,
    paddingHorizontal: `${A4.marginMm}mm`,
    fontFamily: "DejaVuSans",
    fontSize: 10,
    color: "#0F172A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#D8E4EC",
    paddingBottom: 8,
  },
  name: { fontSize: 13, fontFamily: "DejaVuSans", fontWeight: "bold", marginBottom: 2 },
  muted: { fontSize: 9, color: "#5F6F7F", marginBottom: 1 },
  clinic: { fontSize: 9, fontFamily: "DejaVuSans", fontWeight: "bold", marginTop: 4 },
  logoBox: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderColor: "#D8E4EC",
    backgroundColor: "#EEF6FB",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { fontSize: 11, fontFamily: "DejaVuSans", fontWeight: "bold", color: "#01387E" },
  docTitle: {
    marginTop: 10,
    fontSize: 12,
    fontFamily: "DejaVuSans",
    fontWeight: "bold",
    color: "#011B4B",
  },
  patient: {
    marginTop: 12,
    marginBottom: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: "#D8E4EC",
    backgroundColor: "#F6FAFD",
  },
  patientLabel: {
    fontSize: 8,
    fontFamily: "DejaVuSans",
    fontWeight: "bold",
    color: "#5F6F7F",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  sectionTitle: {
    marginTop: 10,
    marginBottom: 4,
    fontSize: 11,
    fontFamily: "DejaVuSans",
    fontWeight: "bold",
    color: "#01387E",
    borderBottomWidth: 1,
    borderBottomColor: "#EEF6FB",
    paddingBottom: 2,
  },
  paragraph: { fontSize: 10, lineHeight: 1.45, marginBottom: 6 },
  footer: {
    position: "absolute",
    left: `${A4.marginMm}mm`,
    right: `${A4.marginMm}mm`,
    bottom: `${A4.marginMm - 2}mm`,
    borderTopWidth: 1,
    borderTopColor: "#D8E4EC",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#5F6F7F",
  },
  banner: { fontFamily: "DejaVuSans", fontWeight: "bold", color: "#B45309" },
});

function PdfHeader({
  profile,
  documentTitle,
}: {
  profile: ProfessionalProfile;
  documentTitle: string;
}) {
  const crmLine = [profile.crm ? `CRM ${profile.crm}` : null, profile.crmUf]
    .filter(Boolean)
    .join(" / ");
  const mark = initialsFromName(profile.professionalName);

  return (
    <View>
      <View style={styles.headerRow}>
        <View style={{ flexGrow: 1, paddingRight: 8 }}>
          <Text style={styles.name}>
            {profile.professionalName.trim() || "Profissional não informado"}
          </Text>
          {profile.specialtyLabel ? (
            <Text style={styles.muted}>{profile.specialtyLabel}</Text>
          ) : null}
          {crmLine ? <Text style={styles.muted}>{crmLine}</Text> : null}
          {profile.rqe ? <Text style={styles.muted}>RQE {profile.rqe}</Text> : null}
          {profile.clinicName ? (
            <Text style={styles.clinic}>{profile.clinicName}</Text>
          ) : null}
          {profile.clinicAddressLine ? (
            <Text style={styles.muted}>{profile.clinicAddressLine}</Text>
          ) : null}
          {profile.phone ? <Text style={styles.muted}>{profile.phone}</Text> : null}
        </View>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>{profile.logoUrl ? "DEMO" : mark}</Text>
        </View>
      </View>
      <Text style={styles.docTitle}>{documentTitle}</Text>
    </View>
  );
}

function PdfDocumentView({
  profile,
  paginated,
}: {
  profile: ProfessionalProfile;
  paginated: PaginatedDocument;
}) {
  return (
    <Document
      author="evolUSG"
      subject={DEMO_BANNER}
      title="Modelo demonstrativo evolUSG"
    >
      {paginated.pages.map((page) => {
        const grouped = groupPageBlocks(page.blocks);
        return (
          <Page key={page.pageNumber} size="A4" style={styles.page}>
            <PdfHeader documentTitle={paginated.documentTitle} profile={profile} />
            {grouped.patient ? (
              <View style={styles.patient}>
                <Text style={styles.patientLabel}>Identificação do paciente</Text>
                <Text style={{ fontFamily: "DejaVuSans", fontWeight: "bold", marginTop: 4 }}>
                  {grouped.patient.patientLabel}
                </Text>
                <Text style={styles.muted}>{grouped.patient.patientMeta}</Text>
              </View>
            ) : null}
            {grouped.sections.map((section) => (
              <View key={`${page.pageNumber}-${section.title}`}>
                <Text style={styles.sectionTitle} wrap={false}>
                  {section.title}
                </Text>
                {section.paragraphs.map((paragraph, idx) => (
                  <Text key={`${section.title}-${idx}`} style={styles.paragraph}>
                    {paragraph}
                  </Text>
                ))}
              </View>
            ))}
            <View style={styles.footer} fixed>
              <View>
                <Text style={styles.banner}>{DEMO_BANNER}</Text>
                {profile.clinicName ? <Text>{profile.clinicName}</Text> : null}
              </View>
              <Text>
                Página {page.pageNumber} de {paginated.pageCount}
              </Text>
            </View>
          </Page>
        );
      })}
    </Document>
  );
}

async function readableToUint8Array(
  stream: NodeJS.ReadableStream,
): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return new Uint8Array(Buffer.concat(chunks));
}

export async function renderDemoPdf(input: {
  profile: ProfessionalProfile;
  content: DemoDocumentContent;
}): Promise<Uint8Array> {
  ensurePdfFontsRegistered();
  const paginated = paginateDocument(input.content, input.profile);
  const instance = pdf(
    <PdfDocumentView paginated={paginated} profile={input.profile} />,
  );
  // toBuffer() no @react-pdf/renderer retorna ReadableStream (não Buffer).
  const stream = await instance.toBuffer();
  return readableToUint8Array(stream);
}

export function isPdfBuffer(bytes: Uint8Array): boolean {
  if (bytes.length < 5) {
    return false;
  }
  const head = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  return head === "%PDF";
}
