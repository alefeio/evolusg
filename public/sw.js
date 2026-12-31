/* EvolUSG PWA v1. Network only, intentionally no CacheStorage, IndexedDB,
 * offline sync, PHI persistence, skipWaiting, clients.claim or reload.
 * Only ordinary GET document navigation is handled. Auth, all API calls,
 * form submissions, uploads and downloads are left to the browser.
 */
const OFFLINE_DOCUMENT = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EvolUSG • Sem conexão</title><style>body{background:#f6fafd;color:#011b4b;font:1rem/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100dvh;margin:0;padding:24px;box-sizing:border-box}main{background:#fff;padding:32px;border:1px solid #d8e4ec;border-radius:16px;max-width:420px}h1{font-size:1.5rem}a{display:inline-block;background:#0152ac;color:white;text-decoration:none;border-radius:10px;padding:12px 18px;font-weight:600;margin-top:8px}</style><main><strong>EvolUSG</strong><h1>Sem conexão com a internet</h1><p>Por segurança, os dados do sistema não ficam disponíveis offline.</p><p>Quando a conexão voltar, acesse o EvolUSG novamente.</p><a href="/app">Voltar ao EvolUSG</a></main></html>`;

function documentNavigation(request) {
  if (request.method !== "GET" || request.mode !== "navigate" || request.destination !== "document") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  // Catch only the public landing and authenticated HTML document navigation.
  // Even when serving a generic fallback, never handle API/auth/downloads.
  return url.pathname === "/" || url.pathname === "/conheca" || url.pathname === "/app" || url.pathname.startsWith("/app/");
}

self.addEventListener("fetch", event => {
  if (!documentNavigation(event.request)) return;
  event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() => new Response(OFFLINE_DOCUMENT,{
    status:503,
    headers:{
      "Content-Type":"text/html; charset=utf-8",
      "Cache-Control":"no-store, private",
      "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
    },
  })));
});
// Installation and updates use the browser's normal service-worker lifecycle.
// A new worker activates only after its old controlled clients close. There is
// no forced reload, so a doctor's unsaved examination is not interrupted.
