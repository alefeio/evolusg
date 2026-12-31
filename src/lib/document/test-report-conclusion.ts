import type { DemoDocumentContent } from "@/lib/professional/fixtures";
export const MAX_TEST_CONCLUSION=2000;
/** Optional human-authored test text; never inferred, never persisted. */
export function withTestConclusion(content:DemoDocumentContent,conclusion:string):DemoDocumentContent {
 const value=conclusion.trim();
 if(!value)return content;
 return {...content,sections:content.sections.map(s=>s.title==="8. Observação de conclusão"
 ?{...s,paragraphs:[value,"Texto inserido pelo usuário para homologação, sem validade clínica e sem assinatura."]}:s)};
}
