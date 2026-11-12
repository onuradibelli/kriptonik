/* Kriptonik — Service Worker kill-switch
 *
 * Önceki PWA servis çalışanı (cache-first statik + sayfa önbelleği) yeni deploy
 * sonrası bayat HTML/eski chunk adları sunup 404 + hydration hatası üretiyordu.
 * Bu yüzden PWA önbelleği tamamen kaldırıldı.
 *
 * Bu dosya hâlâ /sw.js olarak servis ediliyor ki daha önce kayıt olmuş eski
 * servis çalışanları bu güncellemeyi alınca KENDİLERİNİ kayıttan çıkarıp
 * tüm Cache API önbelleklerini temizlesin. 24 saat sonra artık hiçbir
 * istemcide SW kalmaz; bu dosya da silinmiş kabul edilebilir.
 */
const VERSION = 'kriptonik-unregister-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Tüm Cache API önbelleklerini sil (eski statik + sayfa + API önbellekleri)
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      // Tüm açık istemcilere uygula
      await self.clients.claim();
      // Her istemcide kendi kaydını kaldır
      const list = await self.clients.matchAll({ type: 'window' });
      await Promise.all(
        list.map((c) => {
          try {
            return c.registration.unregister();
          } catch {
            return Promise.resolve();
          }
        })
      );
    })()
  );
});

// Hiçbir istek artık SW'den yanıtlanmaz: yönlendirmeyi tamamen bırak
self.addEventListener('fetch', () => {
  /* no-op */
});
