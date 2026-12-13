import { describe, expect, it } from "vitest";
import { getPwaWorkerOptions } from "@/lib/pwa";

describe("PWA service worker path", () => {
  it("uses the repository subpath for GitHub Pages", () => {
    expect(getPwaWorkerOptions("/sakina-quran-worship-companion/")).toEqual({
      scriptUrl: "/sakina-quran-worship-companion/sw.js",
      scope: "/sakina-quran-worship-companion/",
      updateViaCache: "none",
    });
  });

  it("normalizes a root base path", () => {
    expect(getPwaWorkerOptions("/")).toEqual({
      scriptUrl: "/sw.js",
      scope: "/",
      updateViaCache: "none",
    });
  });

  it("adds a trailing slash when the bundler base omits it", () => {
    expect(getPwaWorkerOptions("/sakina-quran-worship-companion")).toEqual({
      scriptUrl: "/sakina-quran-worship-companion/sw.js",
      scope: "/sakina-quran-worship-companion/",
      updateViaCache: "none",
    });
  });
});
