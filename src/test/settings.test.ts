import { describe, expect, it } from "vitest";
import { defaultSettings, effectiveUiScale, loadSettings, loadSettingsWithStatus, parseSettings, saveSettings, saveSettingsWhenReadable, SETTINGS_STORAGE_KEY } from "@/lib/settings";

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("settings persistence", () => {
  it("round-trips saved settings", () => {
    const s = memoryStorage();
    saveSettings(s, { ...defaultSettings, theme: "dark", calculationMethod: "Egyptian" });
    const loaded = loadSettings(s);
    expect(loaded.theme).toBe("dark");
    expect(loaded.calculationMethod).toBe("Egyptian");
  });

  it("falls back to defaults on corrupt JSON", () => {
    const s = memoryStorage();
    s.setItem(SETTINGS_STORAGE_KEY, "{not json");
    expect(loadSettings(s)).toEqual(defaultSettings);
  });

  it("keeps valid fields and resets invalid ones individually", () => {
    const parsed = parseSettings({ theme: "dark", uiFontScale: 99, hijriAdjustment: 5 });
    expect(parsed.theme).toBe("dark");
    expect(parsed.uiFontScale).toBe(1);
    expect(parsed.hijriAdjustment).toBe(0);
  });

  it("rejects out-of-range coordinates", () => {
    expect(parseSettings({ location: { latitude: 200, longitude: 0 } }).location).toBeNull();
  });

  it("persists senior mode and both chosen text scales across reloads", () => {
    const storage = memoryStorage();
    const preferences = {
      ...defaultSettings,
      seniorMode: true,
      uiFontScale: 1.3,
      quranFontScale: 1.6,
    };

    expect(saveSettings(storage, preferences)).toBe(true);
    const restored = loadSettings(storage);

    expect(restored.seniorMode).toBe(true);
    expect(restored.uiFontScale).toBe(1.3);
    expect(restored.quranFontScale).toBe(1.6);
    expect(effectiveUiScale(restored)).toBe(1.3);
  });

  it("reports when browser storage rejects writes", () => {
    const unavailable = { setItem: () => { throw new Error("storage blocked"); } };
    expect(saveSettings(unavailable, defaultSettings)).toBe(false);
  });

  it("reports read availability separately from fallback settings", () => {
    const unavailable = { getItem: () => { throw new Error("storage blocked"); } };
    expect(loadSettingsWithStatus(unavailable)).toEqual({ settings: defaultSettings, available: false });
    expect(loadSettingsWithStatus(memoryStorage())).toEqual({ settings: defaultSettings, available: true });
  });

  it("falls back safely when browser storage rejects reads", () => {
    const unavailable = { getItem: () => { throw new Error("storage blocked"); } };
    expect(loadSettings(unavailable)).toEqual(defaultSettings);
  });

  it("keeps senior mode at its minimum readable scale when a smaller scale was saved", () => {
    expect(effectiveUiScale({ seniorMode: true, uiFontScale: 0.9 })).toBe(1.25);
    expect(effectiveUiScale({ seniorMode: false, uiFontScale: 0.9 })).toBe(0.9);
  });
  it("does not overwrite saved bytes when the initial storage read fails", () => {
    let writes = 0;
    const damaged = {
      getItem: () => "{recoverable but malformed",
      setItem: () => { writes += 1; },
    };
    const loaded = loadSettingsWithStatus(damaged);
    expect(loaded.available).toBe(false);
    expect(saveSettingsWhenReadable(damaged, defaultSettings, loaded.available)).toBeNull();
    expect(writes).toBe(0);
  });

  it("persists settings only after storage was read successfully", () => {
    const storage = memoryStorage();
    const loaded = loadSettingsWithStatus(storage);
    expect(saveSettingsWhenReadable(storage, { ...defaultSettings, theme: "dark" }, loaded.available)).toBe(true);
    expect(loadSettings(storage).theme).toBe("dark");
    expect(saveSettingsWhenReadable(storage, defaultSettings, false)).toBeNull();
  });

});
