import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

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

const publicDirectory = resolve(process.cwd(), "public");
const manifest = JSON.parse(
  readFileSync(resolve(publicDirectory, "manifest.webmanifest"), "utf8"),
) as WebAppManifest;

describe("SAKINA install manifest", () => {
  it("declares a standalone Arabic RTL experience without locking screen orientation", () => {
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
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

  it("declares a maskable launcher icon", () => {
    expect(
      manifest.icons.some(
        (entry) =>
          entry.purpose?.split(/\s+/).includes("maskable") &&
          entry.type === "image/png",
      ),
    ).toBe(true);
  });
  it("provides a valid Apple touch icon referenced by the root document", () => {
    const rootRoute = readFileSync(
      resolve(process.cwd(), "src/routes/__root.tsx"),
      "utf8",
    );
    const iconPath = resolve(publicDirectory, "icons/apple-touch-icon.png");

    expect(rootRoute).toContain('rel: "apple-touch-icon"');
    expect(rootRoute).toContain('href: "/icons/apple-touch-icon.png"');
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
    expect(rootRoute).toContain('register("/sw.js", { scope: "/", updateViaCache: "none" })');
  });

  it("announces a waiting update and explains the safe close-and-reopen flow", () => {
    expect(rootRoute).toContain('registration.addEventListener("updatefound"');
    expect(rootRoute).toContain('worker.state === "installed" && navigator.serviceWorker.controller');
    expect(rootRoute).toContain('registration?.update()');
    expect(rootRoute).toContain('document.addEventListener("visibilitychange", checkForUpdate)');
    expect(rootRoute).toContain('role="status"');
    expect(rootRoute).toContain("أغلق جميع نوافذ سكينة وافتحها مجددًا");
    expect(rootRoute).not.toContain("registration.waiting.postMessage");
  });

  it("removes update listeners on cleanup and ignores callbacks after disposal", () => {
    expect(rootRoute).toContain('registration.removeEventListener("updatefound", updateFoundHandler)');
    expect(rootRoute).toContain('installingWorker.removeEventListener("statechange", installingWorkerStateHandler)');
    expect(rootRoute).toContain('document.removeEventListener("visibilitychange", checkForUpdate)');
    expect(rootRoute).toContain('if (!disposed && document.visibilityState === "visible")');
    expect(rootRoute).toContain("if (disposed) return;");
    expect(rootRoute).toContain('worker.state === "activated" || worker.state === "redundant"');
  });

  it("limits caching to same-origin icons and content-hashed build assets", () => {
    expect(worker).toContain('url.origin === self.location.origin');
    expect(worker).toContain('url.pathname.startsWith("/assets/")');
    expect(worker).toContain("STATIC_PATHS.has(url.pathname)");
    expect(worker).toContain("isHashedBuildAsset(url)");
  });

  it("does not intercept page navigation, APIs, Quran data, or audio requests", () => {
    expect(worker).toContain('if (request.method !== "GET") return;');
    expect(worker).toContain("if (!isCacheableStaticAsset(url)) return;");
    expect(worker).not.toContain('caches.match("/")');
    expect(worker).not.toContain("request.destination === \"document\"");
    expect(worker).not.toMatch(/\.mp3|\.m4a|\.ogg|supabase\.co/);
  });

  it("does not cache the manifest or the service worker script itself", () => {
    expect(worker).not.toContain('"/manifest.webmanifest"');
    expect(worker).not.toContain('"/sw.js"');
  });

  it("waits for existing clients before activating an update, then removes only older SAKINA caches", () => {
    expect(worker).not.toContain('self.addEventListener("install"');
    expect(worker).not.toContain("self.skipWaiting()");
    expect(worker).toContain('self.addEventListener("activate"');
    expect(worker).toContain('key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME');
    expect(worker).toContain("await self.clients.claim()");
  });

  it("does not let cache cleanup failures block service worker activation", () => {
    const cleanupStart = worker.indexOf("// Cache cleanup is best-effort");
    const claim = worker.indexOf("await self.clients.claim()", cleanupStart);
    expect(cleanupStart).toBeGreaterThanOrEqual(0);
    expect(worker.slice(cleanupStart, claim)).toContain("try {");
    expect(worker.slice(cleanupStart, claim)).toContain("} catch {");
    expect(claim).toBeGreaterThan(cleanupStart);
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
    expect(worker).toContain("const excess = requests.length - MAX_CACHE_ENTRIES;");
    expect(worker).toContain("requests.slice(0, excess)");
  });
});
