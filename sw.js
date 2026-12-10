// Offline support: after one visit on Wi-Fi, every page, photo and script is
// served from the phone's cache. Map tiles and fonts are cached as you view them.
const VERSION = 'vn2026-v12';
const CORE = [
  './', 'index.html', 'Vietnam_Trip_Things_To_Do.html', 'Hanoi.html', 'Sapa.html', 'PhuQuoc.html',
  'DaNang_HoiAn.html', 'BaNaHills.html', 'Saigon.html', 'Phrasebook.html', 'Tools.html', 'Flights.html', 'Docs.html', 'Vouchers.html', 'Evisa.html',
  'assets/style.css?v=12', 'assets/city.js?v=12', 'assets/leaflet.css?v=12', 'assets/docs.js?v=12', 'assets/docs-data.js?v=12',
  'images/bana_bridge.jpg', 'images/bana_cable.jpg', 'images/bana_french.jpg', 'images/bana_pagoda.jpg',
  'images/danang_basket.jpg', 'images/danang_dragon.jpg', 'images/dn_beach.jpg', 'images/dn_marble.jpg',
  'images/hanoi_hat.jpg', 'images/hanoi_incense.jpg', 'images/hanoi_lake.jpg', 'images/hanoi_old.jpg',
  'images/hanoi_old1.jpg', 'images/hanoi_puppet.jpg', 'images/hanoi_train.jpg', 'images/hoian.jpg',
  'images/hoian1.jpg', 'images/hoian_bridge.jpg', 'images/pq_beach.jpg', 'images/pq_cable.jpg',
  'images/pq_fire.jpg', 'images/pq_grandworld.jpg', 'images/pq_island.jpg', 'images/pq_sunset.jpg',
  'images/sapa.jpg', 'images/sapa_cable.jpg', 'images/sapa_catcat.jpg', 'images/sapa_fansipan.jpg',
  'images/sapa_rice.jpg', 'images/sg_benthanh.jpg', 'images/sg_l81.jpg', 'images/sg_nguyenhue.jpg',
  'images/sg_postoffice.jpg', 'images/sg_skyline.jpg',
  /* encrypted docs (written by tools/lock_docs.py) */ 'docs/0e059bd6636eb461.bin', 'docs/12d694d89e770334.bin', 'docs/3daf6e5b1c008cd4.bin', 'docs/4c35dca21ae1aa5d.bin', 'docs/4caa7f2db29786f6.bin', 'docs/507eb0e31ffbb2d8.bin', 'docs/6eb71073475e1981.bin', 'docs/95115def8b36303b.bin', 'docs/96629c6470da5e60.bin', 'docs/a461f9b0357bd8ec.bin', 'docs/a94bf780e95e8d6d.bin', 'docs/b4edfef8f5e83aa5.bin', 'docs/c62ef16825fa5d36.bin', 'docs/d062c11aff8d6c28.bin', 'docs/d8ac50207b13d8b6.bin', 'docs/dfb49161de9dc5db.bin', 'docs/dfd5f56f74ebde6e.bin', 'docs/ed4d3b65c711c5e6.bin', 'docs/ee08fd3e507c082b.bin', 'docs/f9760f83cf00cda6.bin', 'docs/fad2df2743efe11a.bin',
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
