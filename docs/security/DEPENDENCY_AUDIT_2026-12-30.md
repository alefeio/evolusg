# Dependency security audit — 2026-12-30

## Finding
- CVE-2026-139877 / GHSA-f763-mv98-7rv9 (mysql2 <=3.24.6; fixed in 3.25.0): https://github.com/advisories/GHSA-f763-mv98-7rv9
- Current production source resolves mysql2 3.24.4 transitively from Prisma and Better Auth.
- The application uses PostgreSQL (PrismaPg); no MySQL adapter is configured. No exploitation or patient-data impact is established by this dependency advisory.
- Full audit additionally reports GHSA-p9q2-3w37-w9wr (minimatch 11.0.0–11.0.24 in the TypeScript ESLint development dependency); see https://github.com/advisories/GHSA-p9q2-3w37-w9wr.
- The previous baseline's historical audit is not evidence that today's dependency audit is clean.

## Candidate
Pin mysql2 to 3.25.0 and minimatch under @typescript-eslint/typescript-estree to 11.0.25 with narrow npm overrides, and regenerate the lockfile; do not jump Prisma major versions. No clinical code, schema, database migration, deployment settings or authentication changes. The existing effect override is retained.
Full npm audit: zero reported vulnerabilities after installation of the patched candidate, including development dependencies. Technical validation uses only local synthetic records. Review and authorize the separate PR before merging; repeat dependency audit on each candidate and integrate security baseline into open branches after acceptance. Keep REAL_PATIENT_DATA_ALLOWED=false.
