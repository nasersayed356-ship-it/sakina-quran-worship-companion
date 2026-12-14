import { createBrowserHistory, createMemoryHistory } from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";
import { navigateBackOrHome } from "@/lib/navigation";

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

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

  it("detects that a directly opened browser route has no in-app back entry", () => {
    window.history.replaceState(null, "", "/quran");

    const history = createBrowserHistory();
    const actions: string[] = [];

    expect(history.canGoBack()).toBe(false);

    navigateBackOrHome(
      history.canGoBack(),
      () => actions.push("back"),
      () => actions.push("home"),
    );

    expect(actions).toEqual(["home"]);
  });

  it("detects an in-app browser navigation entry", () => {
    window.history.replaceState(null, "", "/");

    const history = createBrowserHistory();
    history.push("/quran", {});

    expect(history.canGoBack()).toBe(true);
  });
});
