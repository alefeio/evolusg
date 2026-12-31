# PWA EvolUSG — instalação e privacidade (31/12/2026)

## Uso

No navegador, **Instalar EvolUSG** está na landing, na página de acesso, no menu autenticado e na versão móvel do início. Chrome/Edge podem mostrar a confirmação nativa; se não estiver disponível, o botão apresenta os passos para Android, desktop e Safari (Compartilhar → Adicionar à Tela de Início). O ícone do app é o símbolo extraído da logomarca aprovada, com PNGs de 192/512 pixels, máscara segura e Apple Touch Icon de 180 pixels. O manifesto tem identidade estável, modo standalone, início em /app e escopo /. A sessão continua autenticada pela aplicação, não por instalação. Não é preciso instalar novamente após atualização.

## Rede e atualização

O EvolUSG precisa de internet para o atendimento. O service worker NÃO usa Cache Storage, IndexedDB, armazenamento de dados, sincronização de formulários, notificações, precaching ou estratégia offline de dados. Intercepta somente navegação GET de HTML de /, /conheca e /app, busca a rede com no-store e, se indisponível, entrega uma página genérica 503 sem informações ou identificadores da paciente. Em autenticação, API, IA, áudio, upload, exportação, download, requisições Next e ações POST ele não intervém. As rotas privadas, de conta e API recebem Cache-Control private/no-store e CDN no-store.

Uma alteração ao script do worker aguarda o ciclo de vida normal. A interface pode mostrar uma orientação não intrusiva de atualização, sem chamada skipWaiting, sem clients.claim e sem reload. Salve o exame, encerre todas as janelas do EvolUSG e abra de novo. A aplicação busca a versão vigente pela rede, sem depender de cache de app. O conteúdo já aberto no formulário permanece em memória até o médico salvar ou descartar: o worker não apaga, transmite ou tenta salvar esse conteúdo offline.

## Validação em ambiente isolado

- 239 testes unitários (incluindo manifesto e política de rede do worker), mais 5 testes de integração com PostgreSQL local vazio; cinco migrations existentes somente nesse banco.
- Typecheck, ESLint dos arquivos alterados e build aprovados.
- 24 verificações Chromium de regressão clínica anteriores + 11 de PWA: opção de instalação e largura de tela móvel/desktop, ícones/manifesto, service worker registrado, ação do botão com evento simulado, instruções de fallback; cabeçalhos no-store efetivos e CacheStorage vazio durante autenticação, navegação e resposta de API; formulário fictício preservado; navegação sem internet retorna 503 neutra e restauração de rede carrega a ficha novamente sem cache. Nenhum erro JavaScript não tratado.
- Chromium DevTools: `Page.getInstallabilityErrors` devolveu `[]`.
- Script: `scripts/qa-pwa-local.py`, requer Playwright e caminho de Chromium; use exclusivamente banco e servidor de teste locais com dados fictícios (127.0.0.1:3051).
- O teste headless não pode confirmar a instalação nativa no sistema operacional nem Safari real de iPhone/iPad. A confirmação de instalação fica para a homologação nos dispositivos, depois da publicação segura. Não representa autorização de uso clínico real.

Não foram acessados dados reais ou alteradas migrations, produção ou banco compartilhado. O PWA não muda o gate de isolamento de ambientes ou de emissão clínica.

Referências técnicas: [critérios de instalabilidade](https://web.dev/articles/install-criteria), [solicitação de instalação](https://web.dev/learn/pwa/installation-prompt) e [guia MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
