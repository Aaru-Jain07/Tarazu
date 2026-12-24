// Keeps the app working without internet. Pages and code: newest first, saved copy when offline. Pictures and fonts: saved copy first.
const C = 'tarazu-2', APP = ['app/', 'app/index.html', 'app/app.js?v=2', 'app/app.css?v=2', 'css/site.css?v=9', 'app/manifest.webmanifest', 'app/icon.svg', 'app/icon-192.png', 'js/brain.js', 'js/store.js', 'js/account.js', 'js/understand.js', 'js/engine.js', 'js/dukaan.js', 'js/shop.js', 'js/film.js', 'js/film-info.js', ...['plate', 'beam', 'panL', 'panR', 'goods1', 'goods2', 'goods3', 'coins1', 'coins2'].flatMap(n => [`film/dock_${n}.webp`, `film/hero_${n}.webp`]), ...['rozha-one-latin-400', 'rozha-one-devanagari-400', 'hind-latin-400', 'hind-latin-600', 'hind-latin-700', 'hind-devanagari-400', 'hind-devanagari-600', 'hind-devanagari-700'].map(n => `fonts/${n}-normal.woff2`)];
addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => Promise.all(APP.map(u => c.add(u).catch(() => {})))).then(() => skipWaiting())); });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => clients.claim())); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const keep = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; };
  e.respondWith(/\/(film|fonts)\//.test(u.pathname) ? caches.match(e.request).then(h => h || fetch(e.request).then(keep)) : fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || (e.request.mode === 'navigate' ? caches.match('app/index.html') : Response.error()))));
});
