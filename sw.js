/* Jeu hors connexion : le réseau d'abord (toujours la dernière version), la copie locale sinon. */
const CACHE = 'pic-et-pouf-13';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/levels.js', 'js/audio.js', 'js/heroes.js', 'js/world.js', 'js/net.js', 'js/robot.js', 'js/game.js',
  'fonts/baloo2.woff2', 'fonts/londrina-400.woff2', 'fonts/londrina-900.woff2', 'icons/icone-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('pic-et-pouf-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
