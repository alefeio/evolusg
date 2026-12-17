/**
 * Controles de segurança da exportação demonstrativa (TECH-02 / TECH-02.2).
 *
 * RATE LIMIT: contador em memória por instância de processo/isolate.
 * Em serverless/multi-instância NÃO é proteção distribuída global —
 * apenas mitiga rajadas no mesmo isolate.
 *
 * Antes da liberação clínica (TECH-03/TECH-04), avaliar rate limiting
 * distribuído (ex.: store compartilhado). Não contratar serviços nesta etapa.
 */

export const EXPORT_MAX_BODY_BYTES = 4_096;
export const EXPORT_RATE_WINDOW_MS = 60_000;
export const EXPORT_RATE_MAX_PER_WINDOW = 8;
export const EXPORT_MAX_CONCURRENT_PER_USER = 1;

type RateBucket = {
  windowStart: number;
  count: number;
  inFlight: number;
};

const buckets = new Map<string, RateBucket>();

function pruneExpiredBuckets(now = Date.now()): void {
  for (const [userId, bucket] of buckets) {
    const expired = now - bucket.windowStart >= EXPORT_RATE_WINDOW_MS;
    if (expired && bucket.inFlight === 0) {
      buckets.delete(userId);
    }
  }
}

function getBucket(userId: string): RateBucket {
  const now = Date.now();
  pruneExpiredBuckets(now);
  const existing = buckets.get(userId);
  if (!existing || now - existing.windowStart >= EXPORT_RATE_WINDOW_MS) {
    const fresh: RateBucket = {
      windowStart: now,
      count: 0,
      // Preserva inFlight se a janela expirou no meio de uma exportação.
      inFlight: existing?.inFlight ?? 0,
    };
    buckets.set(userId, fresh);
    return fresh;
  }
  return existing;
}

/** Testes / reset local. */
export function resetExportSecurityState(): void {
  buckets.clear();
}

/** Exposto para testes de limpeza. */
export function exportSecurityBucketCount(): number {
  return buckets.size;
}

export type RateLimitDecision =
  | { ok: true }
  | { ok: false; error: "RATE_LIMITED" | "EXPORT_BUSY" };

export function beginExportRequest(userId: string): RateLimitDecision {
  const bucket = getBucket(userId);
  if (bucket.inFlight >= EXPORT_MAX_CONCURRENT_PER_USER) {
    return { ok: false, error: "EXPORT_BUSY" };
  }
  if (bucket.count >= EXPORT_RATE_MAX_PER_WINDOW) {
    return { ok: false, error: "RATE_LIMITED" };
  }
  bucket.count += 1;
  bucket.inFlight += 1;
  return { ok: true };
}

/**
 * Libera slot de concorrência — deve ser chamado em finally (sucesso ou falha).
 */
export function endExportRequest(userId: string): void {
  const bucket = buckets.get(userId);
  if (!bucket) return;
  bucket.inFlight = Math.max(0, bucket.inFlight - 1);
  if (
    bucket.inFlight === 0 &&
    Date.now() - bucket.windowStart >= EXPORT_RATE_WINDOW_MS
  ) {
    buckets.delete(userId);
  }
}

/**
 * Lê o body com teto em bytes durante o stream (não confia só em Content-Length).
 */
export async function readRequestBodyLimited(
  request: Request,
  maxBytes: number = EXPORT_MAX_BODY_BYTES,
): Promise<
  | { ok: true; text: string }
  | { ok: false; error: "PAYLOAD_TOO_LARGE" | "INVALID_BODY" }
> {
  const declared = request.headers.get("content-length");
  if (declared) {
    const n = Number(declared);
    if (Number.isFinite(n) && n > maxBytes) {
      return { ok: false, error: "PAYLOAD_TOO_LARGE" };
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: true, text: "" };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
        return { ok: false, error: "PAYLOAD_TOO_LARGE" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, error: "INVALID_BODY" };
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder("utf-8").decode(merged) };
}

/**
 * Proteção de origem para POST autenticado por cookie de sessão.
 * Aceita Origin/Referer alinhados a BETTER_AUTH_URL (e localhost em dev).
 * Não amplia allowlist de forma indiscriminada.
 */
export function assertExportOrigin(request: Request): boolean {
  const base = (process.env.BETTER_AUTH_URL || "").replace(/\/$/, "");
  const allowed = new Set<string>();
  if (base) {
    try {
      allowed.add(new URL(base).origin);
    } catch {
      // ignore invalid
    }
  }
  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
    allowed.add("http://127.0.0.1:3000");
  }

  const origin = request.headers.get("origin");
  if (origin) {
    return allowed.has(origin);
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return false;
}
