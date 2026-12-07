import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { NAV_ITEMS } from "@/lib/nav";

describe("App routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it.each(NAV_ITEMS.map((i) => i.to))("matches a page for %s", (path) => {
    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the radio heritage route after route generation", () => {
    expect(router.matchRoutes("/radio-heritage").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the Islamic library route after route generation", () => {
    expect(router.matchRoutes("/library").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("has all 14 sections in the navigation", () => {
    expect(NAV_ITEMS).toHaveLength(14);
    expect(NAV_ITEMS.some((item) => item.to === "/radio-heritage")).toBe(true);
    expect(NAV_ITEMS.some((item) => item.to === "/library")).toBe(true);
  });
});
