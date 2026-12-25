/* Service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu.
   API Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'eraport-1.18.2';
var ASET = ['./', 'index.html', 'css/style.css?v=1.18.2', 'js/config.js?v=1.18.2', 'js/ikon.js?v=1.18.2', 'js/inti.js?v=1.18.2', 'js/hal-umum.js?v=1.18.2', 'js/hal-guru.js?v=1.18.2',
  'js/hal-wali.js?v=1.18.2', 'js/hal-admin.js?v=1.18.2', 'js/hal-transkrip.js?v=1.18.2', 'js/ekspor.js?v=1.18.2', 'fonts/plus-jakarta-sans-latin-400-normal.woff2', 'fonts/plus-jakarta-sans-latin-500-normal.woff2',
  'fonts/plus-jakarta-sans-latin-600-normal.woff2', 'fonts/plus-jakarta-sans-latin-700-normal.woff2', 'img/icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== VERSI; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;            // API GAS & pihak ketiga: langsung ke jaringan
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(function () { return caches.match('index.html'); })); return; }
  e.respondWith(caches.open(VERSI).then(function (c) { return c.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
    return hit || net;
  }); }));
});
