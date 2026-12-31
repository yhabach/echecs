/* Garde le jeu sur l'appareil pour jouer sans Internet. En ligne, la page est rafraîchie d'abord. */
var CACHE = "echecs-VERSION_AUTO", FICHIERS = ["./", "index.html", "manifest.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (K) { return Promise.all(K.filter(function (k) { return k.indexOf("echecs-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  function garde(p) { if (p && p.ok) { var c = p.clone(); e.waitUntil(caches.open(CACHE).then(function (k) { return k.put(r, c); })); } return p; }
  function local() { return caches.match(r, { ignoreSearch: true }).then(function (p) { return p || (r.mode === "navigate" ? caches.match("index.html") : undefined); }); }
  if (r.mode === "navigate") e.respondWith(new Promise(function (ok) { // réseau, ou copie locale après trois secondes
    var fini = false; function rend(p) { if (p && !fini) { fini = true; ok(p); } } var t = setTimeout(function () { local().then(rend); }, 3000);
    fetch(r).then(garde).then(function (p) { clearTimeout(t); if (p.ok) rend(p); else local().then(function (l) { rend(l || p); }); }, function () { clearTimeout(t); local().then(function (l) { rend(l || Response.error()); }); });
  })); else e.respondWith(local().then(function (p) { return p || fetch(r).then(garde); }));
});
