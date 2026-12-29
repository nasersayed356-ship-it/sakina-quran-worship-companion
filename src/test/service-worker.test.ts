import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

function createWorkerHarness() {
  const listeners: Record<string, (event: Record<string, unknown>) => void> = {};
  const entries = new Map<string, Map<string, unknown>>();
  const cacheFor = (name: string) => {
    let values = entries.get(name);
    if (!values) {
      values = new Map();
      entries.set(name, values);
    }
    return {
      add: vi.fn(async (url: string) => values!.set(url, url.endsWith("index.html") ? { text: async () => '<script src="./assets/app.js"></script><link href="./assets/app.css" rel="stylesheet"/><script src="https://cdn.example.test/external.js"></script>' } : { url, asset: true })),
      match: vi.fn(async (request: string | Request) => values!.get(typeof request === "string" ? request : request.url)),
      put: vi.fn(async (request: string | Request, response: unknown) => {
        values!.set(typeof request === "string" ? request : request.url, response);
      }),
    };
  };
  const caches = {
    open: vi.fn(async (name: string) => cacheFor(name)),
    keys: vi.fn(async () => [...entries.keys()]),
    delete: vi.fn(async (name: string) => entries.delete(name)),
    match: vi.fn(async (request: string) => {
      for (const values of entries.values()) {
        const found = values.get(request);
        if (found) return found;
      }
      return undefined;
    }),
  };
  const self = {
    registration: { scope: "https://example.test/sakina/" },
    clients: { claim: vi.fn(async () => undefined) },
    addEventListener: (name: string, callback: (event: Record<string, unknown>) => void) => {
      listeners[name] = callback;
    },
  };
  const fetch = vi.fn();
  const source = readFileSync("public/sw.js", "utf8");
  runInNewContext(source, { self, caches, fetch, URL, Response, Promise });
  return { listeners, entries, caches, fetch, self };
}

describe("SAKINA service worker", () => {
  it("precaches the app shell and removes only outdated SAKINA caches", async () => {
    const worker = createWorkerHarness();
    worker.entries.set("sakina-pwa-old", new Map());
    worker.entries.set("unrelated-cache", new Map());

    let installTask!: Promise<unknown>;
    worker.listeners.install({ waitUntil: (task: Promise<unknown>) => { installTask = task; } });
    await installTask;

    expect(worker.entries.get("sakina-pwa-static-v1")?.has("https://example.test/sakina/index.html")).toBe(true);\n    expect(worker.entries.get("sakina-pwa-static-v1")?.has("https://example.test/sakina/assets/app.js")).toBe(true);\n    expect(worker.entries.get("sakina-pwa-static-v1")?.has("https://example.test/sakina/assets/app.css")).toBe(true);\n    expect(worker.entries.get("sakina-pwa-static-v1")?.has("https://cdn.example.test/external.js")).toBe(false);

    let activateTask!: Promise<unknown>;
    worker.listeners.activate({ waitUntil: (task: Promise<unknown>) => { activateTask = task; } });
    await activateTask;

    expect(worker.entries.has("sakina-pwa-old")).toBe(false);
    expect(worker.entries.has("unrelated-cache")).toBe(true);
    expect(worker.self.clients.claim).toHaveBeenCalledOnce();
  });

  it("does not intercept API, audio, or cross-origin requests", () => {
    const worker = createWorkerHarness();
    const skipped = [
      new Request("https://example.test/sakina/api/profile"),
      new Request("https://example.test/sakina/audio/001.mp3"),
      new Request("https://cdn.example.test/sakina/app.js"),
    ];

    for (const request of skipped) {
      let intercepted = false;
      worker.listeners.fetch({ request, respondWith: () => { intercepted = true; } });
      expect(intercepted).toBe(false);
    }
  });

  it("falls back to the cached app shell when navigation fails offline", async () => {
    const worker = createWorkerHarness();
    const shell = { offline: true };
    worker.entries.set("sakina-pwa-static-v1", new Map([
      ["https://example.test/sakina/index.html", shell],
    ]));
    worker.fetch.mockRejectedValue(new Error("offline"));

    let responseTask!: Promise<unknown>;
    worker.listeners.fetch({
      request: { url: "https://example.test/sakina/quran", method: "GET", mode: "navigate" },
      respondWith: (task: Promise<unknown>) => { responseTask = task; },
    });

    await expect(responseTask).resolves.toBe(shell);
  });
});
