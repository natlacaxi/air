/* TalcoAeronautics - service worker : cache hors-ligne. Incrémente VERSION à chaque déploiement. */
const VERSION = "talcoaeronautics-v2";
const ASSETS = [
  "./", "index.html", "css/style.css",
  "js/data.js", "js/quiz.js", "js/app.js",
  "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/favicon-32.png", "icons/plane.svg",
  "icons/apple-touch-icon.png", "icons/favicon.svg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // liens externes (satellite) non mis en cache

  // Pages : réseau d'abord, cache en secours
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((r) => {
        const copy = r.clone(); caches.open(VERSION).then((c) => c.put("index.html", copy)); return r;
      }).catch(() => caches.match("index.html"))
    );
    return;
  }
  // Fichiers statiques : cache d'abord, mise à jour en arrière-plan
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((r) => {
        if (r && r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
