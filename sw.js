/* Generated at build time. Do not edit. */
const CACHE = "mala-igraonica-76b9eb526d";
const PRECACHE = ["/apple-touch-icon.png","/assets/index-BeXpaIYv.js","/assets/index-CcLDOWyw.css","/favicon.svg","/icon-192.png","/icon-512.png","/icon-maskable.png","/index.html","/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (path === "/sw.js") return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const query = { ignoreVary: true, ignoreSearch: true };
    const cached = async () => (await cache.match(req, query)) || (await cache.match(path, query));
    if (req.mode === "navigate") {
      try {
        const fresh = await fetch(req);
        if (fresh.ok && fresh.type === "basic") await cache.put("/index.html", fresh.clone());
        return fresh;
      } catch {
        return (await cache.match("/index.html", query)) || (await cached()) || new Response("Offline", { status: 503 });
      }
    }
    const hit = await cached();
    if (hit) return hit;
    try {
      const fresh = await fetch(req);
      if (fresh.ok && fresh.type === "basic") await cache.put(path, fresh.clone());
      return fresh;
    } catch {
      return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  })());
});
