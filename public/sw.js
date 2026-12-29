const CACHE_PREFIX = "sakina-pwa-";
const CACHE_NAME = `${CACHE_PREFIX}static-v1`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const shellUrl = new URL("index.html", self.registration.scope);
      try {
        await cache.add(shellUrl.href);
        const shell = await cache.match(shellUrl.href);
        const html = await shell?.text?.();
        if (!html) return;

        const assets = Array.from(
          html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g),
          (match) => new URL(match[1], shellUrl),
        ).filter(
          (url) =>
            url.origin === shellUrl.origin &&
            url.pathname.startsWith(new URL(self.registration.scope).pathname),
        );

        await Promise.allSettled(assets.map((url) => cache.add(url.href)));
      } catch {
        // Keep installation available even if an optional precache request fails.
      }
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);
  if (requestUrl.origin !== scopeUrl.origin || !requestUrl.pathname.startsWith(scopeUrl.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(new URL("index.html", scopeUrl).href, copy);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(new URL("index.html", scopeUrl).href);
          return cached || Response.error();
        }),
    );
    return;
  }

  // Cache only same-origin static files. Never cache API calls, user data,
  // Quran/audio streams, book content, or cross-origin resources.
  if (!/\.(?:js|css|woff2?|ttf|otf|png|jpe?g|webp|svg|ico)$/i.test(requestUrl.pathname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    }),
  );
});
