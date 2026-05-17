// HIGIS — Service Worker v1.0
// Cache offline para funcionar sem internet

const CACHE_NAME = 'higis-v1';
const ASSETS = [
  './orcamento_familiar_higis.html',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js'
];

// ── Instalação: faz cache dos arquivos principais ──────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Cache inicial');
      return cache.addAll(ASSETS).catch(err => {
        console.warn('[SW] Falha ao cachear alguns recursos:', err);
      });
    })
  );
  self.skipWaiting();
});

// ── Ativação: remove caches antigos ───────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME)
          .map(k => { console.log('[SW] Removendo cache antigo:', k); return caches.delete(k); })
      )
    )
  );
  self.clients.claim();
});

// ── Fetch: cache-first para assets, network-first para o resto ──
self.addEventListener('fetch', event => {
  const { request } = event;

  // Ignora requisições não-GET e chrome-extension
  if (request.method !== 'GET') return;
  if (request.url.startsWith('chrome-extension')) return;

  // Estratégia: Cache First (serve do cache se disponível)
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      // Não está no cache: busca na rede e salva
      return fetch(request)
        .then(response => {
          // Salva uma cópia no cache para uso futuro
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          // Offline e não está em cache: retorna página principal como fallback
          if (request.destination === 'document') {
            return caches.match('./orcamento_familiar_higis.html');
          }
        });
    })
  );
});

// ── Mensagem de controle ───────────────────────────────
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});
