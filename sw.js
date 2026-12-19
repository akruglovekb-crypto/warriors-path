// Service worker: makes the app open offline.
// Bump VERSION on every release so phones pick up the new index.html.
var VERSION = "wp-v12";
var SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon-64.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Pages: network first (fresh code when online), cache when offline.
// Everything else (icons, Google Fonts): cache first, then network.
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  // Google sign-in and Drive sync go straight to the network, never to the cache.
  var host = new URL(r.url).hostname;
  if (host !== self.location.hostname && !/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(host)) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then(function (res) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put("index.html", copy); });
      return res;
    }).catch(function () { return caches.match("index.html"); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) {
    return hit || fetch(r).then(function (res) {
      if (res.ok || res.type === "opaque") { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(r, copy); }); }
      return res;
    });
  }));
});
