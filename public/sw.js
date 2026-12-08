const CACHE_PREFIX = "sakina-static-";
const CACHE_NAME = `${CACHE_PREFIX}v4`;
const APP_SCOPE = new URL(self.registration.scope).pathname;
const OFFLINE_URL = new URL("offline.html", self.registration.scope);
const MAX_CACHE_ENTRIES = 100;
const MAX_RETAINED_PREVIOUS_CACHES = 2;

const STATIC_PATHS = new Set([
  "favicon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
]);

function scopeRelativePath(url) {
  if (url.origin !== self.location.origin || !url.pathname.startsWith(APP_SCOPE)) return null;
  return url.pathname.slice(APP_SCOPE.length);
}

function isHashedBuildAsset(url) {
  const path = scopeRelativePath(url);
  return path !== null && path.startsWith("assets/") &&
    /-[A-Za-z0-9_-]{6,}\\.(?:js|css|woff2?|ttf|otf)$/.test(path);
}

function isCacheableStaticAsset(url) {
  return (
    (STATIC_PATHS.has(scopeRelativePath(url)) || isHashedBuildAsset(url))
  );
}

function hasExpectedStaticContentType(url, response) {
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const path = scopeRelativePath(url);
  if (path === null) return false;
  if (STATIC_PATHS.has(path)) return contentType.startsWith("image/png");

  const extension = path.split(".").pop()?.toLowerCase();
  if (extension === "js") return /javascript|ecmascript/.test(contentType);
  if (extension === "css") return contentType.includes("text/css");
  if (["woff", "woff2", "ttf", "otf"].includes(extension ?? "")) {
    return /font|octet-stream/.test(contentType);
  }
  return false;
}

async function pruneCache(cache) {
  const requests = await cache.keys();
  // Keep the offline navigation fallback outside the evictable asset budget.
  const evictable = requests.filter((request) => {
    const url = new URL(request.url);
    return url.href !== OFFLINE_URL.href;
  });
  const excess = evictable.length - MAX_CACHE_ENTRIES;
  if (excess <= 0) return;

  // Cache.keys() preserves insertion order; evict the oldest assets first.
  await Promise.all(evictable.slice(0, excess).map((request) => cache.delete(request)));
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

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // Best-effort fallback caching must not block service worker updates.
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.add(OFFLINE_URL);
      } catch {
        // Normal network behavior remains available if Cache Storage fails.
      }
    })(),
  );
});

// Activate a waiting update only after the page explicitly requests it.
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const previousCaches = keys.filter(
        (key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME,
      );
      // Keep a small rollback window for tabs still running an older app bundle.
      // Cache Storage returns cache names in creation order, so retain the newest
      // previous generations and prune only generations outside that window.
      const expiredCaches = previousCaches.slice(
        0,
        Math.max(0, previousCaches.length - MAX_RETAINED_PREVIOUS_CACHES),
      );
      await Promise.all(expiredCaches.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Dynamic/authenticated HTML is never cached. Show a static fallback only
  // when a same-origin navigation fails at the network layer.
  if (request.mode === "navigate" && request.method === "GET") {
    const navigationUrl = new URL(request.url);
    if (navigationUrl.origin !== self.location.origin) return;

    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch (error) {
          try {
            const cache = await caches.open(CACHE_NAME);
            const fallback = await cache.match(OFFLINE_URL);
            if (fallback) {
              const headers = new Headers(fallback.headers);
              headers.set("cache-control", "no-store");
              return new Response(fallback.body, {
                status: 503,
                statusText: "Service Unavailable",
                headers,
              });
            }
          } catch {
            // Preserve the original network error if the fallback is unavailable.
          }
          throw error;
        }
      })(),
    );
    return;
  }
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

          // A tab controlled by this worker may still request a chunk from its
          // previous app bundle. Search retained generations before the network.
          const cacheNames = await caches.keys();
          const previousCacheNames = cacheNames.filter(
            (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
          );
          for (const previousCacheName of previousCacheNames.reverse()) {
            try {
              const previousCache = await caches.open(previousCacheName);
              const previousResponse = await previousCache.match(request);
              if (previousResponse) return previousResponse;
            } catch {
              // A stale cache must not prevent the normal network request.
            }
          }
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
