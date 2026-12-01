// Offline support: pages, scripts and styles load from the network first, so updates arrive at once.
// Bible text and fonts are served from the cache and refreshed in the background.
const CACHE='bible-verses-v4';
const SHELL=['./','index.html','sermon.html','theme.css','app.css','sermon.css','manifest.webmanifest','icon.svg','bible.json','bible-metadata.json','prayers.json','app.js','book-descriptions.js','button-hints.js','category-browser.js','contextual-titles.js','devotional-exports.js','devotional-features.js','enhance.js','help-tour.js','icons.js','psalm-spotlight.js','red-letter-ranges.js','sermon.js','tool-sidebar.js','verse-text.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  const fresh=url.origin===location.origin&&!/\.(json|svg)$/.test(url.pathname);
  e.respondWith(caches.open(CACHE).then(async cache=>{
    const hit=await cache.match(req,{ignoreSearch:true});
    const net=fetch(req).then(res=>{if(res.ok||res.type==='opaque')cache.put(req,res.clone());return res;});
    if(fresh)return net.catch(()=>hit||Response.error());
    if(hit){net.catch(()=>{});return hit;}
    return net;
  }));
});
