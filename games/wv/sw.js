// v6.2 offline cache: map tiles, the atlas and elevation images are cached after the first visit, so the next load is much faster.
// Scripts and pages are network-first (always fresh when online, cached copy when offline).
const V = 'rr-v6-4';
const BIG = /\/(tiles|xtra|maps)\/|map\.json\.gz|elevation-tiles-prod|three\.module/;
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.startsWith('rr-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  if (u.protocol !== 'https:' && u.hostname !== 'localhost') return;
  if (BIG.test(u.href)) {
    e.respondWith(caches.open(V).then(async c => { const hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()).catch(() => { }); return res; }));
  } else if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) caches.open(V).then(c => c.put(r, res.clone())); return res; }).catch(() => caches.match(r)));
  }
});
