// Service worker: guarda el juego en el celular para jugar sin internet.
const CACHE = 'sigilo-202612270300';
// Three.js va en un cajón aparte que NO se borra al actualizar (cambiarlo solo si cambia la versión de three.js).
const LIBS = 'sigilo-librerias-r128';
// Si internet tarda más que esto, se abre lo guardado (señal floja = como sin señal).
const ESPERA = 3000;
const conTiempo = (p, ms) => new Promise((ok, mal) => {
  const t = setTimeout(() => mal(new Error('lento')), ms);
  p.then(r => { clearTimeout(t); ok(r); }, err => { clearTimeout(t); mal(err); });
});
const LOCAL = ['./', 'index.html', 'manifest.json', 'pedro_model.js', 'clara_model.js', 'vigia_model.js', 'sereno_model.js',
  'zorro_model.js', 'corona_model.js', 'escenario_model.js', 'trasandino_model.js', 'playa_model.js', 'via_model.js', 'teatro_model.js', 'finca_model.js', 'entorno_model.js', 'ui/madera.jpg', 'ui/racimo.webp', 'ui/racimo-chico.webp', 'icons/icon-192.png', 'icons/icon-512.png'];
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(LOCAL)).then(() => caches.open(LIBS)).then(c => Promise.all(CDN.map(u =>
    c.match(u).then(hit => hit || c.add(new Request(u, { mode: 'cors' }))
      // si no hay internet, se rescata la copia que había en la versión anterior
      .catch(() => caches.match(u).then(old => old && c.put(u, old))).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Primero la red para la página (así se ven las actualizaciones), primero el caché para lo demás
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const isPage = req.mode === 'navigate';
  if (isPage) {
    const red = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)); } return r; });
    e.waitUntil(red.catch(() => {}));
    e.respondWith(conTiempo(red, ESPERA).catch(() => caches.match('index.html').then(hit => hit || red)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && (req.url.startsWith(self.location.origin) || CDN.includes(req.url) || req.url.includes('fonts.g'))) { const cp = r.clone(); caches.open(CDN.includes(req.url) || req.url.includes('fonts.g') ? LIBS : CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
