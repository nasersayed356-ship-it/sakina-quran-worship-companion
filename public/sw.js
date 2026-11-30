const CACHE_PREFIX = "sakina-static-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const MAX_CACHE_ENTRIES = 100;

const STATIC_PATHS = new Set([
  "/favicon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
]);

function isHashedBuildAsset(url) {
  return (
    url.pathname.startsWith("/assets/") &&
    /-[A-Za-z0-9_-]{6,}\\.(?:js|css|woff2?|ttf|otf)$/.test(url.pathname)
  );
}

function isCacheableStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (STATIC_PATHS.has(url.pathname) || isHashedBuildAsset(url))
  );
}

function hasExpectedStaticContentType(url, response) {
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  if (STATIC_PATHS.has(url.pathname)) return contentType.startsWith("image/png");

  const extension = url.pathname.split(".").pop()?.toLowerCase();
  if (extension === "js") return /javascript|ecmascript/.test(contentType);
  if (extension === "css") return contentType.includes("text/css");
  if (["woff", "woff2", "ttf", "otf"].includes(extension ?? "")) {
    return /font|octet-stream/.test(contentType);
  }
  return false;
}

async function pruneCache(cache) {
  const requests = await cache.keys();
  const excess = requests.length - MAX_CACHE_ENTRIES;
  if (excess <= 0) return;

  // Cache.keys() preserves insertion order; evict the oldest entries first.
  await Promise.all(requests.slice(0, excess).map((request) => cache.delete(request)));
}

async function cachePublicResponse(cache, request, url, response) {
  const cacheControl = (response.headers.get("cache-control") ?? "").toLowerCase();
  const isPublicCacheable =
    response.ok &&
    response.type === "basic" &&
    response.status === 200 &&
    response.headers.get("vary") !== "*" &&
    hasExpectedStaticContentType(url, response) &&
    !cacheControl.includes("private") &&
    !cacheControl.includes("no-store");

  if (!isPublicCacheable) return;

  // A full cache must never break a successful network response.
  try {
    await cache.put(request, response.clone());
    await pruneCache(cache);
  } catch {
    // Ignore quota and Cache API failures; the network response still works.
  }
}

// Do not call skipWaiting(): an updated worker must wait until existing
// clients controlled by the previous worker have closed. This keeps their
// cached, content-hashed chunks available until those clients are gone.

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Cache cleanup is best-effort: Cache Storage failures must not block
      // activation or leave the application without a controlling worker.
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        );
      } catch {
        // Keep the existing caches; the active worker can still serve the app.
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;

  const url = new URL(request.url);
  if (!isCacheableStaticAsset(url)) return;

  event.respondWith(
    (async () => {
      let cache;
      try {
        cache = await caches.open(CACHE_NAME);
      } catch {
        // Cache Storage must never become a dependency for serving the app.
        return fetch(request);
      }

      // Content-hashed build assets are immutable and safe for cache-first.
      if (isHashedBuildAsset(url)) {
        try {
          const cached = await cache.match(request);
          if (cached) return cached;
        } catch {
          return fetch(request);
        }

        const response = await fetch(request);
        await cachePublicResponse(cache, request, url, response);
        return response;
      }

      // Stable icon URLs use network-first so a newly deployed icon replaces
      // the cached copy; the old icon is only a fallback while offline.
      try {
        const response = await fetch(request);
        await cachePublicResponse(cache, request, url, response);
        return response;
      } catch (error) {
        try {
          const cached = await cache.match(request);
          if (cached) return cached;
        } catch {
          // Preserve the original network error if Cache Storage also fails.
        }
        throw error;
      }
    })(),
  );
});
