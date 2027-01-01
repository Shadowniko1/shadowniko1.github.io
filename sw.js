var FILE = /^\/[^\/]+\.(png|jpe?g|gif|webp|svg|mp4|webm|mp3|css|js)$/i;

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.mode === 'navigate' && url.origin === location.origin && FILE.test(url.pathname)) {
    e.respondWith(Response.redirect('/', 302));
  }
});
