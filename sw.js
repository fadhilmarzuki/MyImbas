// MyImbas service worker — cache aplikasi + pustaka CDN supaya boleh guna tanpa internet
const V = 'myimbas-v1.1'; // samakan dengan APP_VERSION dalam index.html
const CDN = 'myimbas-cdn';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V && k !== CDN).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);

  if (u.origin === location.origin) {
    if (e.request.mode === 'navigate') {
      // rangkaian dahulu supaya versi baharu sentiasa diambil
      e.respondWith(
        fetch(e.request)
          .then(r => { const cp = r.clone(); caches.open(V).then(c => c.put('./index.html', cp)); return r; })
          .catch(() => caches.match('./index.html'))
      );
      return;
    }
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }

  if (/(^|\.)cdn\.jsdelivr\.net$|(^|\.)cdnjs\.cloudflare\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(CDN).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }));
  }
});
