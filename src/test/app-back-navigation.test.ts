import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { navigateBackOrHome } from "@/lib/navigation";

describe("safe in-app back navigation", () => {
  it("recognizes an internal history entry and returns to the previous route", () => {
    const history = createMemoryHistory({ initialEntries: ["/"] });

    expect(history.canGoBack()).toBe(false);

    history.push("/quran", {});
    expect(history.canGoBack()).toBe(true);

    history.back();
    expect(history.canGoBack()).toBe(false);
  });

  it("uses internal back when a previous application entry exists", () => {
    const actions: string[] = [];

    navigateBackOrHome(
      true,
      () => actions.push("back"),
      () => actions.push("home"),
    );

    expect(actions).toEqual(["back"]);
  });

  it("returns to the home route when a section was opened directly", () => {
    const actions: string[] = [];

    navigateBackOrHome(
      false,
      () => actions.push("back"),
      () => actions.push("home"),
    );

    expect(actions).toEqual(["home"]);
  });
});
