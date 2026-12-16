# ADR-016 — Security Dependency Baseline (SEC-DEPENDENCIES-01)

- **Status:** PROPOSED (aguarda revisão independente)
- **Escopo:** correção de vulnerabilidades de dependências; sem novas funcionalidades de produto.
- **Base:** `main` @ `deea8da` (TECH-01). Independente do PR #18 (TECH-02).

## Contexto

A auditoria pré-release da TECH-02 identificou advisories críticos/altos em runtime (`next`, `better-auth`, `zod`) e transitivos (`sharp`, `effect` via Prisma CLI). A correção foi antecipada em branch própria para não acoplar o merge funcional da TECH-02.

## Decisão

1. Atualizar **Next.js** e **eslint-config-next** para **16.5.2** (linha estável corrigida; inclui fixes de Image Optimization / `next/og` / `use cache`).
2. Atualizar **Better Auth** e adaptadores alinhados (`@better-auth/prisma-adapter`, `@better-auth/memory-adapter`) para **1.7.30**.
3. Atualizar **Zod** para **4.6.7**.
4. Confirmar **sharp ≥ 0.35.5** resolvido por Next (observado **0.35.6**).
5. Endurecer `next.config` (`dangerouslyAllowSVG: false`, `remotePatterns: []`) sem mudar produto.
6. Limitar a coleção bruta de `transducersUsed` com `TRANSDUCER_RAW_COLLECTION_MAX = 8` **antes** de `filter`/`Set`. O teto é técnico (proteção de processamento), não regra médica. Tipos e normalização clínica permanecem os mesmos.
7. Introduzir **override justificado** `effect@3.22.6` porque `@prisma/config@7.10.1` pina `effect@3.20.0` (GHSA-7589-6fvf-x4pw) e o `npm audit` sugere downgrade incorreto de Prisma para 6.12.0. Compatibilidade validada com `prisma generate` e gates.

## Atualizações transitivas do lockfile

O `npm install` a partir de `package.json` com faixas `^` resolveu patches/minors adicionais. Compatibilidade:

| Pacote | Antes (deea8da) | Depois | Justificativa |
|---|---|---|---|
| `react` / `react-dom` | 19.1.0 | 19.3.1 | Peer de Next 16.5.2 aceita `^19.0.0`; tipos `@types/react*` já em 19.3.x. Build e testes App Router passaram. |
| `prisma` / `@prisma/client` | 7.10.0 | 7.10.1 | Patch da mesma minor 7.10; schema inalterado; generate + migrate local OK. |
| `vitest` | 4.1.11 | 4.1.12 | Patch de desenvolvimento da mesma minor. |
| `vite` | 8.3.0 | 8.4.4 | Transitivo de Vitest; gates de teste passaram. |
| `mysql2` | 3.15.3 | 3.24.4 | Transitivo Prisma/Better Auth; app usa PostgreSQL, não MySQL. |
| `cross-spawn` | 7.0.6 | 7.1.2 | Transitivo ESLint; correção de GHSA-ghv9-86vm-4v8m (dev). |

## Fora de escopo

- Upgrade major Prisma 8 (RC).
- OAuth / Magic Link / Production / migrations remotas.
- Alterações no motor clínico ou TECH-03.

## Consequências

+ Elimina findings críticos/altos reportados por `npm audit` na árvore atual.
+ Mantém Better Auth e-mail+senha + Prisma PostgreSQL.
− Override de `effect` deve ser revisitado quando Prisma 7.x pinar versão ≥ 3.22.1.
− Regressão de auth/sessão exige UAT humano complementar após CI.

## Alternativas

| Alternativa | Por que não |
|---|---|
| `npm audit fix --force` | Pode forçar majors quebrados (ex.: Prisma 6) |
| Esperar Prisma 8 estável | Adia correção do Effect sem necessidade |
| Manter Next 16.3.4 | Mantém RCE críticos no framework instalado |
