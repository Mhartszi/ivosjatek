const CACHE_NAME = 'piara-sör-v5';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './zene.js',
  './kartyak.js',
  './minijatekok.js',
  './buszozas.html',
  './kerek.html',
  './bomba.html',
  './licit.js',
];

const OPTIONAL_ASSETS = [
  // Képek és avatarok
  './images/logo.png',
  './images/icon.png',
  './images/geri.png',
  './images/misi.png',
  './images/matesz.png',
  './images/marci.png',
  './images/olcsi.png',
  './images/csan.png',

  // QTE eseményképek
  './images/mindenkiiszik.png',
  './images/cigiszunet.png',
  './images/traktor.png',
  './images/teliszulinap.png',
  './images/telefonkezelo.png',
  './images/hanyas.png',
  './images/sor.png',
  './images/magyarpeter.png',

  // Aláfestő zenék (A / B / később C)
  './audio/ivosjatek_a.wav',
  './audio/ivosjatek_b.wav',
  // './audio/ivosjatek_c.wav',

  // Saját hangeffektek (ha valamelyik hiányzik, hiba nélkül átugorja)
  './soundeffects/kartya.wav',
  './soundeffects/tick.wav',
  './soundeffects/reroll.wav',
  './soundeffects/bomb_tick.wav',
  './soundeffects/explosion.wav',
  './soundeffects/win.wav',
  './soundeffects/lose.wav',
  './soundeffects/end.wav',
  './soundeffects/mindenkiiszik.wav',
  './soundeffects/cigiszunet.wav',
  './soundeffects/hanyas.wav',
  './soundeffects/sor.wav',
  './soundeffects/magyarpeter.wav'
];

// Telepítés: minden elérhető fájlt biztonságosan elment offline-ra
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)));
      await Promise.allSettled(OPTIONAL_ASSETS.map((url) => cache.add(url)));
    })
  );
});

// Aktiválás: régi gyorsítótárak takarítása
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Lekérések kezelése
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isCodeOrDoc =
    req.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.json');

  if (isCodeOrDoc) {
    // Network-First: ha van net, friss verzió; offline módban cache
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // Képek és hangok: Cache-First, háttérben automatikusan menti az újakat is
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});