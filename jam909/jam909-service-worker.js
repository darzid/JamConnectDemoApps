const CACHE_NAME = 'Jam909-v1.0.11';
const ASSETS = [
  './',
  
  '/css/styles.css',
  '/images/favicon.ico',
  '/images/copy.png',
  '/images/share.png',
  '/js/jamconnect-audiograph.js',
  '/js/jamconnect-app.js',
  '/js/jamconnect-sequencer.js',
  '/js/controls/knob.js',
  '/js/controls/switch.js',
  '/js/controls/toggle.js',
  '/js/server.js',
  '/js/controls/tabcontrol.js',
  '/js/qrcodemanager.js',
  '/js/controls/visualizer.js',
  '/js/controls/level-meter.js',
  
  '/ts/jamconnect-audiograph.ts',
  '/ts/jamconnect-app.ts',
  '/ts/jamconnect-sequencer.ts',
  '/ts/controls/knob.ts',
  '/ts/controls/switch.ts',
  '/ts/controls/toggle.ts',
  '/ts/server.ts',
  '/ts/controls/tabcontrol.ts',
  '/ts/qrcodemanager.ts',
  '/ts/controls/visualizer.ts',
  '/ts/controls/level-meter.ts',
  
  './css/jam909.css',
  './js/devices/TR909Toms.js',
  './js/devices/TR909Snare.js',
  './js/devices/TR909Rimshot.js',
  './js/jam909-app.js',
  './js/jam909-audiograph.js',
  './js/jam909-sequencer.js',
  './jam909.html',
  
  './ts/devices/TR909Toms.ts',
  './ts/devices/TR909Snare.ts',
  './ts/devices/TR909Rimshot.ts',
  './ts/jam909-app.ts',
  './ts/jam909-audiograph.ts',
  './ts/jam909-sequencer.ts',
  './jam909-ts.html',
  
  './jam909-manifest.json'
];

//ggggggg
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        return response;
      }).catch(() => {
        return caches.match('./jam909.html');
      });
    })
  );
});
