/* SAKINA offline shell cache.
 * Quran/audio streaming, Supabase requests, and personal recordings are never cached here.
 */
const CACHE_PREFIX = "sakina-shell-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const root = new URL("./", self.registration.scope);
    await cache.add(root.href);
    await cache.add(new URL("manifest.webmanifest", root).href);
    await cache.add(new URL("icons/icon-192.png", root).href);
    await cache.add(new URL("icons/icon-512.png", root).href);
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
        .map((name) => caches.delete(name)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const root = new URL("./", self.registration.scope);
        return (await cache.match(root.href)) || Response.error();
      }
    })());
    return;
  }

  // Cache only same-origin app shell assets. Do not cache API or media requests.
  if (!["script", "style", "image", "font", "worker"].includes(request.destination)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
