# ADR-015 — Renderização e exportação documental (TECH-02)

## Status

Aceito (TECH-02 V1)

## Contexto

A TECH-01 homologou a fundação visual A4 do modelo demonstrativo. A TECH-02 precisa de paginação dinâmica e exportação PDF/DOCX sem serviços externos pagos, sem Chromium headless em produção e sem emitir laudo clínico.

## Decisão

| Formato | Biblioteca | Motivo |
| --- | --- | --- |
| PDF | `@react-pdf/renderer` + fontes DejaVu TTF empacotadas | A4 nativo, texto selecionável, acentos PT-BR, Node/Vercel-friendly, sem browser |
| DOCX | `docx` | Pacote OOXML editável, cabeçalho/rodapé, numeração, A4; sem rasterizar o documento |

Paginação: estimativa de altura em mm (`paginateDocument`), compartilhada por preview HTML, PDF e DOCX. Não usa quantidade fixa de seções.

PDF é a referência de fidelidade visual para impressão. DOCX preserva estrutura e identidade; o Word pode redistribuir páginas — equivalência visual absoluta não é prometida.

## Alternativas rejeitadas

- Puppeteer/Playwright/Chromium: peso, memória e complexidade operacional em Vercel.
- Serviços SaaS de PDF/DOCX: custo, egress e dependência externa.
- HTML→PDF via CSS print no cliente: inconsistência entre browsers e pouca garantia server-side.

## Fonte de verdade e paginação (TECH-02.1)

- **Conteúdo** (`DemoDocumentContent` / fixtures) é a única fonte de verdade textual.
- **PDF** (`@react-pdf/renderer` com `wrap` + cabeçalho/rodapé `fixed`): referência de fidelidade de impressão; numeração pelas páginas físicas (`pageNumber`/`totalPages`).
- **Preview HTML**: paginação estimada aprimorada (split de parágrafos, anti-órfão, títulos de continuação) para navegação interativa — pode divergir levemente do PDF.
- **DOCX**: fluxo natural do Word com Header/Footer nativos (sem quebras estimadas do PDF); equivalência de páginas com o PDF **não** é prometida.

## Limitações

- Preview HTML ≠ PDF página a página; PDF é a referência de impressão.
- Rate limit de exportação é **por instância** (memória do processo) — não é proteção distribuída global em serverless.
- DOCX não garante o mesmo corte de página do PDF; o banner demonstrativo está no arquivo exportado, mas um editor pode alterá-lo depois.
- Sem persistência dos arquivos gerados; sem APIMG; sessão autenticada obrigatória.
- Fontes DejaVu redistribuídas sob LICENSE-DejaVu (Bitstream Vera / Arev); PNG da marca demonstrativa empacotado via `outputFileTracingIncludes`.

## Consequências

- Dependências adicionais: `@react-pdf/renderer`, `docx`, fontes DejaVu em `src/lib/document/fonts/`.
- Rota `POST /api/documentos/modelo/export/{pdf|docx}` com fixtures server-side apenas.
- Motor clínico e protocolo obstétrico permanecem inalterados.
