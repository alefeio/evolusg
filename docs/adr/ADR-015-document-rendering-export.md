# ADR-015 — Renderização e exportação documental (TECH-02)

## Status

Aceito (TECH-02 V1) · Homologação humana 35/35 PASS em 15/12/2026  
HEAD homologado: `dfe5381c07556762921a0d42a7a67aeefa265b14`  
PR: https://github.com/alefeio/evolusg/pull/18

## Contexto

A TECH-01 homologou a fundação visual A4 do modelo demonstrativo. A TECH-02 precisa de paginação dinâmica e exportação PDF/DOCX sem serviços externos pagos, sem Chromium headless em produção e sem emitir laudo clínico.

## Decisão (estratégia vigente)

| Camada | Comportamento |
| --- | --- |
| Conteúdo | `DemoDocumentContent` / fixtures — **única fonte de verdade** textual |
| Preview HTML | Paginação **estimada** (`paginateDocument`) para navegação interativa |
| PDF | Paginação **física nativa** do `@react-pdf/renderer` (`wrap` + header/footer `fixed`) — **referência de impressão** |
| DOCX | Fluxo **natural** do editor (Header/Footer nativos; sem quebras estimadas do PDF) |

| Formato | Biblioteca | Motivo |
| --- | --- | --- |
| PDF | `@react-pdf/renderer` + fontes DejaVu TTF empacotadas | A4 nativo, texto selecionável, acentos PT-BR, Node/Vercel-friendly, sem browser |
| DOCX | `docx` | Pacote OOXML editável, cabeçalho/rodapé, numeração, A4; sem rasterizar o documento |

Equivalência visual absoluta entre Preview, PDF e DOCX **não** é prometida. O PDF é a referência de fidelidade para impressão. O Word pode redistribuir páginas.

## Alternativas rejeitadas

- Puppeteer/Playwright/Chromium: peso, memória e complexidade operacional em Vercel.
- Serviços SaaS de PDF/DOCX: custo, egress e dependência externa.
- HTML→PDF via CSS print no cliente: inconsistência entre browsers e pouca garantia server-side.

## Rate limiting (demonstrativo)

- Limite atual: por processo/isolate (memória).
- **Não** é proteção distribuída global em serverless.
- Antes da liberação clínica (TECH-03/TECH-04), avaliar estratégia distribuída.
- Sem contratação de serviços nesta etapa.

## Limitações

- Preview HTML ≠ PDF página a página.
- DOCX não garante o mesmo corte de página do PDF; o banner está no arquivo exportado, mas um editor pode alterá-lo depois.
- Sem persistência dos arquivos gerados; sem APIMG; sessão autenticada obrigatória.
- Fontes DejaVu sob LICENSE-DejaVu; PNG da marca demonstrativa via `outputFileTracingIncludes`.

## Homologação humana

- Homologador: Alexandre Feio
- Data: 15/12/2026 (America/Fortaleza)
- Resultado: **35/35 PASS** (UAT-01…UAT-05), 0 FAIL, 0 pendências
- Inclui abertura e edição no Microsoft Word
- Layout e comportamento homologados devem ser preservados

## Consequências

- Dependências de runtime: `@react-pdf/renderer`, `docx`, fontes DejaVu.
- Dependência de desenvolvimento para inspeção de PDF: `pdfjs-dist` (testes).
- Rota `POST /api/documentos/modelo/export/{pdf|docx}` com fixtures server-side e schema estrito.
- Motor clínico e protocolo obstétrico permanecem inalterados.
