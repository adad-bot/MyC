/* Service worker: offline-first — با به‌روزرسانی هوشمند */
const CACHE = 'aqsat-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

/* فایل‌های برنامه: همیشه اول از شبکه، بعد از کش */
function isAppFile(url) {
  return /\.(js|css|html)$/i.test(url.pathname) || url.pathname.endsWith('/');
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS).catch(() => { }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  let url;
  try { url = new URL(event.request.url); } catch (e) { return; }
  if (url.origin !== location.origin) return;

  /* کد و استایل: شبکه اول (تغییرات سریع دیده شود) */
  if (isAppFile(url)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then(res => {
          try {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(event.request, copy)).catch(() => { });
          } catch (e) { }
          return res;
        })
        .catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  /* بقیهٔ فایل‌ها: کش اول */
  event.respondWith(
    caches.match(event.request).then(hit => {
      if (hit) return hit;
      return fetch(event.request).then(res => {
        try {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(event.request, copy)).catch(() => { });
        } catch (e) { }
        return res;
      });
    })
  );
});
