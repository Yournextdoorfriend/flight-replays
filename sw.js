// Flight Replays service worker: always try the network first, fall back to the last copy when offline.
const V = "3d6bdbfb1c";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open("fr-" + V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("fr-") && k !== "fr-" + V && k !== "fr-data").map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith(".apk")) return;
  const store = u.pathname.includes("/flights/") ? "fr-data" : "fr-" + V;
  // "no-cache" = ask the host every time whether the file changed (it answers "unchanged" cheaply). Without it the
  // phone may keep showing a page for 10 minutes after a new one was published.
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(store).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error()))
  );
});
