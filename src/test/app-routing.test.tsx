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

  it("has all 13 sections in the navigation, including the study workspace", () => {
    expect(NAV_ITEMS).toHaveLength(13);
    expect(NAV_ITEMS.some((item) => item.to === "/knowledge")).toBe(true);
  });
});
