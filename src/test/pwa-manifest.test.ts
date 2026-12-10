import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";

type WebAppManifest = {
  start_url: string;
  scope: string;
  display: string;
  orientation: string;
  lang: string;
  dir: string;
  theme_color: string;
  icons: Array<{
    src: string;
    sizes: string;
    type: string;
    purpose?: string;
  }>;
};

type WorkerEventListener = (event: Record<string, unknown>) => void;

function createWorkerHarness(
  source: string,
  initialEntries: Array<[string, Array<[string, unknown]>]> = [],
  fetchMock: (request: { url: string }) => Promise<unknown> = async () => ({ source: "network" }),
  scope = "https://sakina.example/",
) {
  const listeners = new Map<string, WorkerEventListener>();
  const stores = new Map<string, Map<string, unknown>>();
  for (const [name, entries] of initialEntries) stores.set(name, new Map(entries));

  const requestKey = (request: string | URL | { url: string }) =>
    typeof request === "string" ? request : request instanceof URL ? request.href : request.url;

  const cacheStorage = {
    async open(name: string) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name)!;
      return {
        async match(request: string | { url: string }) {
          return store.get(requestKey(request));
        },
        async put(request: string | { url: string }, response: unknown) {
          store.set(requestKey(request), response);
        },
        async add(request: string) {
          store.set(requestKey(request), { source: "precache" });
        },
        async keys() {
          return Array.from(store.keys()).map((url) => ({ url }));
        },
        async delete(request: string | { url: string }) {
          return store.delete(requestKey(request));
        },
      };
    },
    async keys() {
      return Array.from(stores.keys());
    },
    async delete(name: string) {
      return stores.delete(name);
    },
  };

  const self = {
    location: { origin: "https://sakina.example" },
    registration: { scope },
    clients: { claim: async () => undefined },
    skipWaiting: async () => undefined,
    addEventListener(type: string, listener: WorkerEventListener) {
      listeners.set(type, listener);
    },
  };

  runInNewContext(source, {
    self,
    caches: cacheStorage,
    URL,
    Set,
    Math,
    fetch: fetchMock,
    Headers,
    Response,
  });

  return { listeners, stores };
}

const publicDirectory = resolve(process.cwd(), "public");
const manifest = JSON.parse(
  readFileSync(resolve(publicDirectory, "manifest.webmanifest"), "utf8"),
) as WebAppManifest;

describe("SAKINA install manifest", () => {
  it("declares a standalone Arabic RTL experience without locking screen orientation", () => {
    expect(manifest.start_url).toBe("./");
    expect(manifest.scope).toBe("./");
    expect(manifest.display).toBe("standalone");
    expect(manifest.orientation).toBe("any");
    expect(manifest.lang).toBe("ar");
    expect(manifest.dir).toBe("rtl");
  });

  it("uses the approved emerald browser theme", () => {
    expect(manifest.theme_color.toUpperCase()).toBe("#0B3D2E");
  });

  it("provides existing PNG launcher icons at the required sizes", () => {
    for (const size of [192, 512]) {
      const icon = manifest.icons.find(
        (entry) =>
          entry.sizes === `${size}x${size}` &&
          entry.type === "image/png" &&
          entry.purpose !== "maskable",
      );

      expect(icon, `missing ${size}x${size} PNG icon declaration`).toBeDefined();
      const iconPath = resolve(publicDirectory, icon!.src.replace(/^\//, ""));
      expect(existsSync(iconPath), `missing icon file: ${icon!.src}`).toBe(true);

      const bytes = readFileSync(iconPath);
      expect(bytes.subarray(0, 8)).toEqual(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      );
      expect(bytes.readUInt32BE(16)).toBe(size);
      expect(bytes.readUInt32BE(20)).toBe(size);
    }
  });

  it("uses a dedicated asset for maskable launcher icons", () => {
    const standardIconPaths = new Set(
      manifest.icons
        .filter((entry) => (entry.purpose ?? "any").split(/\s+/).includes("any"))
        .map((entry) => entry.src),
    );
    const maskableIcons = manifest.icons.filter((entry) =>
      entry.purpose?.split(/\s+/).includes("maskable"),
    );

    for (const icon of maskableIcons) {
      expect(icon.type).toBe("image/png");
      expect(standardIconPaths.has(icon.src)).toBe(false);
    }
  });
  it("provides a valid Apple touch icon referenced by the root document", () => {
    const rootRoute = readFileSync(
      resolve(process.cwd(), "src/routes/__root.tsx"),
      "utf8",
    );
    const iconPath = resolve(publicDirectory, "icons/apple-touch-icon.png");

    expect(rootRoute).toContain('rel: "apple-touch-icon"');
    expect(rootRoute).toContain('href: `${import.meta.env.BASE_URL}manifest.webmanifest`');
    expect(rootRoute).toContain('href: `${import.meta.env.BASE_URL}icons/apple-touch-icon.png`');
    expect(existsSync(iconPath)).toBe(true);

    const bytes = readFileSync(iconPath);
    expect(bytes.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(bytes.readUInt32BE(16)).toBeGreaterThan(0);
    expect(bytes.readUInt32BE(20)).toBeGreaterThan(0);
  });

});

describe("SAKINA service worker safety boundary", () => {
  const worker = readFileSync(resolve(publicDirectory, "sw.js"), "utf8");
  const rootRoute = readFileSync(
    resolve(process.cwd(), "src/routes/__root.tsx"),
    "utf8",
  );

  it("registers the service worker only in production browsers that support it", () => {
    expect(rootRoute).toContain('!import.meta.env.PROD');
    expect(rootRoute).toContain('"serviceWorker" in navigator');
    expect(rootRoute).toContain('.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: "none" })');
  });

  it("limits caching to same-origin icons and content-hashed build assets", () => {
    expect(worker).toContain("function scopeRelativePath(url)");
    expect(worker).toContain('url.origin !== self.location.origin || !url.pathname.startsWith(APP_SCOPE)');
    expect(worker).toContain('path.startsWith("assets/")');
    expect(worker).toContain("STATIC_PATHS.has(scopeRelativePath(url))");
    expect(worker).toContain("isHashedBuildAsset(url)");
  });

  it("uses network-first only for same-origin GET navigations and falls back offline", () => {
    expect(worker).toContain('request.mode === "navigate" && request.method === "GET"');
    expect(worker).toContain("navigationUrl.origin !== self.location.origin");
    expect(worker).toContain("return await fetch(request)");
    expect(worker).toContain("cache.match(OFFLINE_URL)");
    expect(worker).toContain('status: 503');
    expect(worker).toContain('headers.set("cache-control", "no-store")');
  });

  it("does not cache dynamic HTML, APIs, Quran data, or audio requests", () => {
    expect(worker).toContain('if (request.method !== "GET" || request.headers.has("range")) return;');
    expect(worker).toContain("if (!isCacheableStaticAsset(url)) return;");
    expect(worker).not.toContain('caches.match("/")');
    expect(worker).not.toMatch(/\.mp3|\.m4a|\.ogg|supabase\.co/);
  });

  it("precaches a standalone offline page without making it an application shell", () => {
    const offlinePath = resolve(publicDirectory, "offline.html");
    expect(existsSync(offlinePath)).toBe(true);
    const offlinePage = readFileSync(offlinePath, "utf8");
    expect(offlinePage).toContain('<html lang="ar" dir="rtl">');
    expect(offlinePage).toContain("أنت غير متصل بالإنترنت");
    expect(offlinePage).toContain("لا تعني أن صفحات الحساب");
    expect(worker).toContain('const CACHE_NAME = `${CACHE_PREFIX}v4`;');
    expect(worker).toContain('cache.add(OFFLINE_URL)');
    expect(worker).toContain("Best-effort fallback caching must not block service worker updates");
    expect(worker).toContain('event.data?.type === "SKIP_WAITING"');
    expect(worker).not.toContain("await self.skipWaiting()");
    expect(rootRoute).toContain('setWaitingWorker(result.waiting)');
    expect(rootRoute).toContain("if (result.installing) watchInstallingWorker()");
    expect(rootRoute).toContain("if (!worker || installingWorker === worker) return");
    expect(rootRoute).toContain('waitingWorker.postMessage({ type: "SKIP_WAITING" })');
    expect(rootRoute).toContain("reloadAfterControllerChange.current = true");
    expect(rootRoute).toContain("hadControllerAtStartup");
    expect(rootRoute).toContain("setIsUpdateActivated(true)");
    expect(rootRoute).toContain("Another open tab may have approved the update");
    expect(rootRoute).toContain("إعادة تحميل سكينة");
    expect(rootRoute).toContain("يتوفر تحديث جديد لسكينة");
    expect(rootRoute).toContain("تحديث سكينة");
  });

  it("keeps the offline fallback out of the bounded asset eviction list", () => {
    expect(worker).toContain("url.href !== OFFLINE_URL.href");
    expect(worker).toContain("const excess = evictable.length - MAX_CACHE_ENTRIES;");
  });

  it("does not cache the manifest or the service worker script itself", () => {
    expect(worker).not.toContain('"/manifest.webmanifest"');
    expect(worker).not.toContain('"/sw.js"');
  });

  it("recovers the update prompt when an approved worker becomes redundant", () => {
    expect(rootRoute).toContain('worker.state === "redundant" && reloadAfterControllerChange.current');
    expect(rootRoute).toContain("setIsUpdating(false)");
    expect(rootRoute).toContain("setUpdateFailed(true)");
    expect(rootRoute).toContain("تعذر إكمال تحديث سكينة");
    expect(rootRoute).toContain("onClick={chunkLoadFailed || updateFailed ? () => window.location.reload() : applyServiceWorkerUpdate}");
  });

  it("offers a deliberate recovery action for recognized lazy-chunk loading failures", () => {
    expect(rootRoute).toContain("function isChunkLoadFailure(reason: unknown): boolean");
    expect(rootRoute).toContain('name === "ChunkLoadError"');
    expect(rootRoute).toContain("failed to fetch dynamically imported module");
    expect(rootRoute).toContain('window.addEventListener("unhandledrejection", onUnhandledRejection)');
    expect(rootRoute).toContain("تعذر تحميل جزء من ملفات سكينة");
    expect(rootRoute).toContain("لن نعيد تحميلها تلقائيًا");
    expect(rootRoute).toContain("chunkLoadFailed || updateFailed ? () => window.location.reload() : applyServiceWorkerUpdate");
  });

  it("ignores queued service-worker update callbacks after the root component unmounts", () => {
    const controllerHandler =
      rootRoute.split("const onControllerChange = () => {")[1]?.split("};")[0] ?? "";
    const installingHandler =
      rootRoute.split("onInstallingStateChange = () => {")[1]?.split("};")[0] ?? "";

    expect(controllerHandler).toContain("if (disposed) return;");
    expect(installingHandler).toContain("if (disposed) return;");
  });

  it("does not activate an update until the page sends explicit user approval", () => {
    const installHandler = worker.split('self.addEventListener("install"')[1]?.split('self.addEventListener("message"')[0] ?? "";
    expect(installHandler).not.toContain("skipWaiting");
    expect(worker).toContain('self.addEventListener("message"');
    expect(worker).toContain('event.data?.type === "SKIP_WAITING"');
    expect(worker).toContain("void self.skipWaiting()");
  });

  it("retains recent asset generations for older open tabs during activation", () => {
    expect(worker).toContain('self.addEventListener("install"');
    expect(worker).toContain('self.addEventListener("activate"');
    expect(worker).toContain("const MAX_RETAINED_PREVIOUS_CACHES = 2;");
    expect(worker).toContain("previousCaches.slice(");
    expect(worker).toContain("previousCaches.length - MAX_RETAINED_PREVIOUS_CACHES");
    expect(worker).toContain("await self.clients.claim()");
    expect(worker).toContain("const previousCacheNames = cacheNames.filter(");
    expect(worker).toContain("const previousResponse = await previousCache.match(request)");
  });

  it("keeps only the two newest previous cache generations on activation", async () => {
    const harness = createWorkerHarness(worker, [
      ["sakina-static-v1", []],
      ["sakina-static-v2", []],
      ["sakina-static-v3", []],
      ["sakina-static-v4", []],
    ]);
    let activation: Promise<unknown> | undefined;
    harness.listeners.get("activate")?.({
      waitUntil(promise: Promise<unknown>) {
        activation = promise;
      },
    });
    await activation;

    expect(Array.from(harness.stores.keys())).toEqual([
      "sakina-static-v2",
      "sakina-static-v3",
      "sakina-static-v4",
    ]);
  });

  it("serves an old hashed chunk from a retained generation before network", async () => {
    const oldChunk = { source: "previous-generation" };
    let networkRequested = false;
    const harness = createWorkerHarness(
      worker,
      [
        ["sakina-static-v2", [["https://sakina.example/assets/old-chunk-AbCdEf12.js", oldChunk]]],
        ["sakina-static-v3", []],
      ],
      async () => {
        networkRequested = true;
        return { source: "network" };
      },
    );
    let responsePromise: Promise<unknown> | undefined;
    harness.listeners.get("fetch")?.({
      request: {
        url: "https://sakina.example/assets/old-chunk-AbCdEf12.js",
        method: "GET",
        mode: "cors",
        headers: { has: () => false },
      },
      respondWith(promise: Promise<unknown>) {
        responsePromise = promise;
      },
    });

    await expect(responsePromise).resolves.toBe(oldChunk);
    expect(networkRequested).toBe(false);
  });

  it("prefers the current generation when the same hashed asset exists in multiple caches", async () => {
    const currentChunk = { source: "current-generation" };
    const harness = createWorkerHarness(worker, [
      ["sakina-static-v2", [["https://sakina.example/assets/shared-AbCdEf12.js", { source: "old-generation" }]]],
      ["sakina-static-v3", [["https://sakina.example/assets/shared-AbCdEf12.js", currentChunk]]],
    ]);
    let responsePromise: Promise<unknown> | undefined;
    harness.listeners.get("fetch")?.({
      request: {
        url: "https://sakina.example/assets/shared-AbCdEf12.js",
        method: "GET",
        mode: "cors",
        headers: { has: () => false },
      },
      respondWith(promise: Promise<unknown>) {
        responsePromise = promise;
      },
    });

    await expect(responsePromise).resolves.toBe(currentChunk);
  });


  it("matches and caches hashed build assets under the registered subpath only", async () => {
    const assetUrl = "https://sakina.example/sakina-quran-worship-companion/assets/main-AbCdEf12.js";
    const response = {
      ok: true,
      type: "basic",
      status: 200,
      headers: { get: (name: string) => name === "content-type" ? "text/javascript" : null },
      clone() { return this; },
    };
    const harness = createWorkerHarness(
      worker,
      [],
      async () => response,
      "https://sakina.example/sakina-quran-worship-companion/",
    );
    let responsePromise: Promise<unknown> | undefined;
    harness.listeners.get("fetch")?.({
      request: { url: assetUrl, method: "GET", mode: "cors", headers: { has: () => false } },
      respondWith(promise: Promise<unknown>) { responsePromise = promise; },
    });
    await expect(responsePromise).resolves.toBe(response);
    expect(harness.stores.get("sakina-static-v4")?.has(assetUrl)).toBe(true);
  });

  it("does not intercept assets outside the registered application scope", () => {
    const harness = createWorkerHarness(
      worker,
      [],
      async () => ({ source: "network" }),
      "https://sakina.example/sakina-quran-worship-companion/",
    );
    let intercepted = false;
    harness.listeners.get("fetch")?.({
      request: {
        url: "https://sakina.example/assets/main-AbCdEf12.js",
        method: "GET",
        mode: "cors",
        headers: { has: () => false },
      },
      respondWith() { intercepted = true; },
    });
    expect(intercepted).toBe(false);
  });

  it("uses network-first refresh for stable icon URLs", () => {
    expect(worker).toContain("Stable icon URLs use network-first");
    expect(worker).toContain("const response = await fetch(request);");
    expect(worker).toContain("const cached = await cache.match(request);");
  });
  it("refuses private, no-store, wildcard-vary, partial, and range responses", () => {
    expect(worker).toContain('request.headers.has("range")');
    expect(worker).toContain('response.headers.get("vary") !== "*"');
    expect(worker).toContain('response.status === 200');
    expect(worker).toContain('cacheControl.includes("private")');
    expect(worker).toContain('cacheControl.includes("no-store")');
  });

  it("does not fail a successful asset request when Cache Storage is unavailable or full", () => {
    expect(worker).toContain("try {");
    expect(worker).toContain("await cache.put(request, response.clone())");
    expect(worker).toContain("Ignore quota and Cache API failures");
  });
  it("falls back to the network if Cache Storage cannot open or read an entry", () => {
    expect(worker).toContain("cache = await caches.open(CACHE_NAME)");
    expect(worker).toContain("Cache Storage must never become a dependency");
    expect(worker).toContain("const cached = await cache.match(request)");
    expect(worker).toContain("return fetch(request)");
  });
  it("validates static asset MIME types before caching", () => {
    expect(worker).toContain("hasExpectedStaticContentType(url, response)");
    expect(worker).toContain('contentType.startsWith("image/png")');
    expect(worker).toContain('contentType.includes("text/css")');
    expect(worker).toContain("/javascript|ecmascript/");
  });

  it("bounds the static cache to prevent unbounded growth across deployments", () => {
    expect(worker).toContain("const MAX_CACHE_ENTRIES = 100;");
    expect(worker).toContain("const excess = evictable.length - MAX_CACHE_ENTRIES;");
    expect(worker).toContain("evictable.slice(0, excess)");
  });

  it("returns the cached Arabic fallback only when a same-origin navigation fails at the network layer", async () => {
    const fallbackUrl = "https://sakina.example/offline.html";
    const fallback = new Response("<main>offline fallback</main>", {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
    const harness = createWorkerHarness(
      worker,
      [["sakina-static-v4", [[fallbackUrl, fallback]]]],
      async () => { throw new TypeError("network unavailable"); },
    );
    let responsePromise: Promise<Response> | undefined;
    harness.listeners.get("fetch")?.({
      request: {
        url: "https://sakina.example/reader",
        method: "GET",
        mode: "navigate",
        headers: { has: () => false },
      },
      respondWith(promise: Promise<Response>) { responsePromise = promise; },
    });

    const response = await responsePromise;
    expect(response?.status).toBe(503);
    expect(response?.headers.get("cache-control")).toBe("no-store");
    await expect(response?.text()).resolves.toContain("offline fallback");
  });

  it("does not replace an HTTP error response with the offline fallback", async () => {
    const fallbackUrl = "https://sakina.example/offline.html";
    const fallback = new Response("offline fallback", { status: 200 });
    const serverError = new Response("server error", { status: 503 });
    const harness = createWorkerHarness(
      worker,
      [["sakina-static-v4", [[fallbackUrl, fallback]]]],
      async () => serverError,
    );
    let responsePromise: Promise<Response> | undefined;
    harness.listeners.get("fetch")?.({
      request: {
        url: "https://sakina.example/reader",
        method: "GET",
        mode: "navigate",
        headers: { has: () => false },
      },
      respondWith(promise: Promise<Response>) { responsePromise = promise; },
    });

    await expect(responsePromise).resolves.toBe(serverError);
  });

  it("does not intercept cross-origin navigations", () => {
    const harness = createWorkerHarness(worker);
    let intercepted = false;
    harness.listeners.get("fetch")?.({
      request: {
        url: "https://external.example/path",
        method: "GET",
        mode: "navigate",
        headers: { has: () => false },
      },
      respondWith() { intercepted = true; },
    });

    expect(intercepted).toBe(false);
  });

});
