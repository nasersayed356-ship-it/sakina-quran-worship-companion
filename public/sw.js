const CACHE_PREFIX = "sakina-static-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;

const STATIC_PATHS = new Set([
  "/favicon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
]);

function isHashedBuildAsset(url) {
  return (
    url.pathname.startsWith("/assets/") &&
    /-[A-Za-z0-9_-]{6,}\.(?:js|css|woff2?|ttf|otf)$/.test(url.pathname)
  );
}

function isCacheableStaticAsset(url) {
  return url.origin === self.location.origin &&
    (STATIC_PATHS.has(url.pathname) || isHashedBuildAsset(url));
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!isCacheableStaticAsset(url)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // Content-hashed build assets are immutable and safe for cache-first.
      if (isHashedBuildAsset(url)) {
        const cached = await cache.match(request);
        if (cached) return cached;

        const response = await fetch(request);
        if (response.ok && response.type === "basic") {
          await cache.put(request, response.clone());
        }
        return response;
      }

      // Stable icon URLs use network-first so a newly deployed icon replaces
      // the cached copy; the old icon is only a fallback while offline.
      try {
        const response = await fetch(request);
        if (response.ok && response.type === "basic") {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw error;
      }
    })(),
  );
});
