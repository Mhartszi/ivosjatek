const CACHE_NAME = 'ivosjatek-v3';

const ASSETS = [
  './',
  './index.html',
  './buszozas.html',
  './kartyak.js',
  './manifest.json',
  './images/icon.png',
  './images/geri.png',
  './images/misi.png',
  './images/matesz.png',
  './images/marci.png',
  './images/olcsi.png',
  './images/csan.png',
  './images/mindenkiiszik.png',
  './images/cigiszunet.png',
  './images/traktor.png',
  './images/teliszulinap.png',
  './images/telefonkezelo.png',
  './images/hanyas.png'
  './images/logo.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(ASSETS.map(url => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});