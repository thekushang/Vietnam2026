// Offline support: after one visit on Wi-Fi, every page, photo and script is
// served from the phone's cache. Map tiles and fonts are cached as you view them.
const VERSION = 'vn2026-v6';
const CORE = [
  './', 'index.html', 'Vietnam_Trip_Things_To_Do.html', 'Hanoi.html', 'Sapa.html', 'PhuQuoc.html',
  'DaNang_HoiAn.html', 'BaNaHills.html', 'Saigon.html', 'Phrasebook.html', 'Tools.html', 'Flights.html',
  'assets/style.css?v=6', 'assets/city.js?v=6', 'assets/leaflet.css?v=6',
  'images/bana_bridge.jpg', 'images/bana_cable.jpg', 'images/bana_french.jpg', 'images/bana_pagoda.jpg',
  'images/danang_basket.jpg', 'images/danang_dragon.jpg', 'images/dn_beach.jpg', 'images/dn_marble.jpg',
  'images/hanoi_hat.jpg', 'images/hanoi_incense.jpg', 'images/hanoi_lake.jpg', 'images/hanoi_old.jpg',
  'images/hanoi_old1.jpg', 'images/hanoi_puppet.jpg', 'images/hanoi_train.jpg', 'images/hoian.jpg',
  'images/hoian1.jpg', 'images/hoian_bridge.jpg', 'images/pq_beach.jpg', 'images/pq_cable.jpg',
  'images/pq_fire.jpg', 'images/pq_grandworld.jpg', 'images/pq_island.jpg', 'images/pq_sunset.jpg',
  'images/sapa.jpg', 'images/sapa_cable.jpg', 'images/sapa_catcat.jpg', 'images/sapa_fansipan.jpg',
  'images/sapa_rice.jpg', 'images/sg_benthanh.jpg', 'images/sg_l81.jpg', 'images/sg_nguyenhue.jpg',
  'images/sg_postoffice.jpg', 'images/sg_skyline.jpg',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && (e.request.mode === 'navigate' || /\.(html|js|css)$/.test(url.pathname) || url.pathname.endsWith('/'))) {
    // pages: try the network first so updates show up, fall back to the saved copy offline
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    return;
  }
  // everything else (photos, scripts, fonts, map tiles): saved copy first, then network
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); }
    return r;
  })));
});
