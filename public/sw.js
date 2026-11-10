/* Kriptonik Service Worker (P3-9)
 * Strateji:
 *  - _next/static (hash'li, immutable): cache-first
 *  - /coins/*.webp, /fonts/*.woff2, ikonlar: cache-first
 *  - HTML navigasyonları: network-first; çevrimdışıysa çevrimiçi iskelet (cache) göster
 *  - /api/*: network-first, cache fallback (canlı veri olduğu için asla eski gösterme — ekranda
 *    bileşenler zaten "Veri alınamadı" durumu çiziyor)
 */
const VERSION = 'kriptonik-v1';
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const API_CACHE = `${VERSION}-api`;

// Kurulumda önbelleğe alınan çevrimdışı iskelet kaynakları
const PRECACHE = [
  '/',
  '/favicon.svg',
  '/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => !k.startsWith(VERSION))
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

const isStaticAsset = (url) =>
  url.pathname.startsWith('/_next/static/') ||
  url.pathname.startsWith('/coins/') ||
  url.pathname.startsWith('/fonts/') ||
  url.pathname.startsWith('/images/') ||
  url.pathname === '/favicon.svg' ||
  url.pathname === '/favicon.ico' ||
  url.pathname === '/manifest.json' ||
  url.pathname === '/icon-192.png' ||
  url.pathname === '/icon-512.png' ||
  url.pathname === '/apple-touch-icon.png' ||
  url.pathname === '/og-image.png';

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // WebSocket'ler ve sse'i vs. buraya hiç sokma
  if (url.pathname.startsWith('/api/csp-report')) return;

  // 1. Statik varlıklar: cache-first (hash'li veya değişmez)
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((c) => c.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // 2. API: network-first — canlı veri taze kalsın; ağ yoksa son bilinen değeri göster
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(API_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // 3. Sayfa navigasyonu: network-first; çevrimdışı → cache, o da yoksa çevrimdışı iskelet
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(PAGE_CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) =>
              cached ||
              caches.match('/').then((home) => home || new Response('Çevrimdışısınız', { status: 503 }))
          )
        )
    );
  }
});
