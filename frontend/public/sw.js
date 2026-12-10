// Sport po dzwonku — minimal service worker (plain JS: browsers load SWs without a build step).
// Caches STATIC ASSETS ONLY (cache-first). Never caches /api/ responses, HTML pages or
// cross-origin requests, so reservations, codes and statuses are always fresh from the network.

const CACHE_NAME = "spd-static-v2";
const PRECACHE = ["/icons/icon-192.png", "/icons/icon-512.png", "/icon.svg"];
const STATIC_EXTENSIONS = /\.(?:js|css|png|jpg|jpeg|svg|webp|ico|woff2?)$/i;

function isStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/api/")) return false;
  if (url.pathname === "/sw.js") return false;
  // Next.js build output is content-hashed, so cache-first is safe.
  if (url.pathname.startsWith("/_next/static/")) return true;
  if (url.pathname.startsWith("/icons/")) return true;
  return !url.search && STATIC_EXTENSIONS.test(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!isStaticAsset(url)) return; // let the browser handle it normally (network)

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        cache.put(request, response.clone());
      }
      return response;
    }),
  );
});
