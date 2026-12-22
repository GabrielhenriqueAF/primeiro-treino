// Service worker: um ajudante que fica entre o app e a internet e entrega os arquivos guardados no celular.
// Por isso o app abre mesmo sem sinal. A lista do que guardar vem de lista-offline.js.
importScripts('./lista-offline.js');

const GUARDA_CASCA = `casca-${self.VERSAO}`;
const GUARDA_MIDIA = `midia-${self.VERSAO_MIDIA}`;

self.addEventListener('install', (e) => {
  // Ou guarda tudo, ou fica com a versão anterior. Nunca metade de cada.
  const pedidos = ['./', ...self.CASCA].map((f) => new Request(f, { cache: 'reload' }));
  e.waitUntil(caches.open(GUARDA_CASCA).then((c) => c.addAll(pedidos)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  const antigas = (nomes) => nomes.filter((n) => /^(casca|midia)-/.test(n) && n !== GUARDA_CASCA && n !== GUARDA_MIDIA);
  e.waitUntil(caches.keys().then((nomes) => Promise.all(antigas(nomes).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

async function animacao(pedido) {
  const guarda = await caches.open(GUARDA_MIDIA);
  const guardada = await guarda.match(pedido, { ignoreSearch: true });
  if (guardada) return guardada;
  const resposta = await fetch(pedido);
  // Se não couber no celular, a animação ainda aparece; só não fica guardada.
  if (resposta.ok) await guarda.put(pedido, resposta.clone()).catch(() => {});
  return resposta;
}

async function daCasca(pedido) {
  const guarda = await caches.open(GUARDA_CASCA);
  const guardado = pedido.mode === 'navigate' ? await guarda.match('./') : await guarda.match(pedido, { ignoreSearch: true });
  return guardado ?? fetch(pedido);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const ehAnimacao = /\/midia\/[^/]+\.webp$/.test(url.pathname);
  e.respondWith(ehAnimacao ? animacao(e.request) : daCasca(e.request));
});
