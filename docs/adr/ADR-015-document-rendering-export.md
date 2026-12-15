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

## Limitações

- Estimativas tipográficas podem divergir levemente do motor PDF/Word em casos extremos.
- Logomarca no PDF/DOCX V1 usa marca tipográfica DEMO/iniciais (SVG externo não é embutido na exportação).
- DOCX não garante o mesmo corte de página do PDF.
- Sem persistência dos arquivos gerados; sem APIMG; sessão autenticada obrigatória.

## Consequências

- Dependências adicionais: `@react-pdf/renderer`, `docx`, fontes DejaVu em `src/lib/document/fonts/`.
- Rota `POST /api/documentos/modelo/export/{pdf|docx}` com fixtures server-side apenas.
- Motor clínico e protocolo obstétrico permanecem inalterados.
