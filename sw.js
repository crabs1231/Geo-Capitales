// Al publicar cambios, sube el número de versión para que se actualice la copia sin internet.
const CACHE = 'geocapitales-11-1';
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'lib/d3.min.js', 'src/estilo.css',
  ...['datos-mapa', 'datos', 'banderas', 'nombres', 'registro', 'juego', 'zonas', 'mares', 'mapa', 'pantallas', 'progreso', 'movil'].map(n => `src/${n}.js`),
  ...[400, 500, 600].map(n => `assets/fuentes/jost-${n}.woff2`),
  ...[180, 192, 512].map(n => `assets/iconos/icono-${n}.png`)];

self.addEventListener('install', e => {
  // "reload" evita guardar una versión vieja que el navegador tenga en su propia memoria.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, {cache: 'reload'})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('geocapitales-') && x !== CACHE).map(x => caches.delete(x)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
