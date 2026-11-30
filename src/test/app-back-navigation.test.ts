import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

describe("safe in-app back navigation", () => {
  it("only goes back when the router has an internal entry", () => {
    const history = createMemoryHistory({ initialEntries: ["/"] });

    expect(history.canGoBack()).toBe(false);

    history.push("/quran", {});
    expect(history.canGoBack()).toBe(true);

    history.back();
    expect(history.canGoBack()).toBe(false);
  });

  it("keeps the fallback decision safe for a directly opened section", () => {
    const history = createMemoryHistory({ initialEntries: ["/quran"] });

    expect(history.canGoBack()).toBe(false);
  });
});
