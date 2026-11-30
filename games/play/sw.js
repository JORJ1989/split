/* Play — offline cache. Serves from cache instantly, refreshes in the background,
   and tells open pages when a new version is ready. */
var CACHE = 'play-v1';
var CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isPage(url) {
  return url.pathname.slice(-1) === '/' || /index\.html$/.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  // Stale-while-revalidate: answer from cache at once, update the cache from
  // the network in the background. When a newer page arrives, notify clients.
  e.respondWith(
    caches.open(CACHE).then(function (c) {
      return c.match(e.request, { ignoreSearch: isPage(url) }).then(function (hit) {
        var net = fetch(e.request).then(function (res) {
          if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
            var copy = res.clone();
            if (hit && isPage(url)) {
              Promise.all([hit.clone().text(), res.clone().text()]).then(function (t) {
                if (t[0] !== t[1]) {
                  self.clients.matchAll({ type: 'window' }).then(function (cs) {
                    cs.forEach(function (cl) { cl.postMessage({ type: 'play-updated' }); });
                  });
                }
              }).catch(function () {});
            }
            c.put(e.request, copy);
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      });
    })
  );
});
