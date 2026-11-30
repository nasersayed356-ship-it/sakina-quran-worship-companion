import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SettingsProvider, useSettings } from "@/hooks/use-settings";
import { SETTINGS_STORAGE_KEY } from "@/lib/settings";

function SettingsProbe() {
  const { ready, settings, storageAvailable, update } = useSettings();
  return (
    <div>
      <span data-testid="ready">{String(ready)}</span>
      <span data-testid="storage">{String(storageAvailable)}</span>
      <span data-testid="theme">{settings.theme}</span>
      <button onClick={() => update({ theme: "dark" })}>تغيير السمة</button>
    </div>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
});

describe("SettingsProvider storage failure handling", () => {
  it("does not overwrite storage when reading is blocked and still applies UI settings", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <SettingsProbe />
      </SettingsProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("true"));
    expect(screen.getByTestId("storage")).toHaveTextContent("false");
    expect(write).not.toHaveBeenCalled();

    screen.getByRole("button", { name: "تغيير السمة" }).click();
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(write).not.toHaveBeenCalled();
  });
  it("uses the validated settings snapshot without reading storage a second time", async () => {
    const get = vi.spyOn(Storage.prototype, "getItem")
      .mockImplementationOnce(() => JSON.stringify({ theme: "dark" }))
      .mockImplementation(() => {
        throw new Error("subsequent storage read should not occur");
      });
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <SettingsProbe />
      </SettingsProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("true"));
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(screen.getByTestId("storage")).toHaveTextContent("true");
    expect(get).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(
      SETTINGS_STORAGE_KEY,
      expect.stringContaining('"theme":"dark"'),
    );
  });

  it("does not strip unknown fields from a possibly newer settings payload", async () => {
    const payload = JSON.stringify({ theme: "light", futurePreference: "preserve-me" });
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, payload);
    const write = vi.spyOn(Storage.prototype, "setItem");
    const read = vi.spyOn(Storage.prototype, "getItem");

    render(
      <SettingsProvider>
        <SettingsProbe />
      </SettingsProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("true"));
    expect(screen.getByTestId("storage")).toHaveTextContent("false");
    screen.getByRole("button", { name: "تغيير السمة" }).click();
    expect(write).toHaveBeenCalledTimes(1); // Initial fixture only; no provider overwrite.
    expect(read).toHaveBeenCalledWith(SETTINGS_STORAGE_KEY);
    read.mockRestore();
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).toBe(payload);
  });

  it("rejects inherited object property names as unknown schema fields", async () => {
    const payload = JSON.stringify({ theme: "light", toString: "not-a-setting" });
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue(payload);
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <SettingsProbe />
      </SettingsProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("true"));
    expect(screen.getByTestId("storage")).toHaveTextContent("false");
    screen.getByRole("button", { name: "تغيير السمة" }).click();
    expect(write).not.toHaveBeenCalled();
  });

  it("does not replace malformed stored JSON with defaults", async () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockReturnValue("{broken-json");
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <SettingsProbe />
      </SettingsProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("true"));
    expect(screen.getByTestId("storage")).toHaveTextContent("false");
    expect(get).toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

});