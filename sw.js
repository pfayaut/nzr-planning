// Garde toute l'application dans le téléphone : elle s'ouvre sans Internet.
// VERSION et FICHIERS sont remplis par outils/version.py. Ne pas les modifier à la main.
const VERSION = 'c4aa87feaec6';
const FICHIERS = [
  './',
  'manifest.webmanifest',
  'styles/app.css',
  'styles/nzr.css',
  'js/app.js',
  'js/dates.js',
  'js/dessins.js',
  'js/donnees.js',
  'js/feuille.js',
  'js/icones.js',
  'js/installation.js',
  'js/logo.js',
  'js/pdf.js',
  'js/planning.js',
  'js/proposition.js',
  'images/icone-192.png',
  'images/icone-512.png',
  'images/logo-blanc.svg',
  'images/logo-gris.svg',
  'Polices/lato-latin-300-normal.woff2',
  'Polices/lato-latin-400-normal.woff2',
  'Polices/lato-latin-700-normal.woff2',
  'Polices/lato-pdf-300.json',
  'Polices/lato-pdf-300.ttf',
  'Polices/lato-pdf-400.json',
  'Polices/lato-pdf-400.ttf',
  'Polices/lato-pdf-700.json',
  'Polices/lato-pdf-700.ttf'
];
const RESERVE = `nzr-planning-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(RESERVE)
      .then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith('nzr-planning-') && n !== RESERVE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(RESERVE).then(async (c) => {
      const garde = await c.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
      return garde ?? fetch(request);
    }),
  );
});
