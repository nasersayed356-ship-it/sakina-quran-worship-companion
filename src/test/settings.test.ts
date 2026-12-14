import { describe, expect, it } from "vitest";
import { defaultSettings, loadSettings, parseSettings, saveSettings, SETTINGS_STORAGE_KEY } from "@/lib/settings";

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

  it("reports unavailable storage instead of claiming a successful save", () => {
    expect(loadSettings(undefined)).toEqual(defaultSettings);
    expect(loadSettings({ getItem: () => { throw new Error("blocked"); } })).toEqual(defaultSettings);
    expect(saveSettings(undefined, defaultSettings)).toBe(false);
    expect(saveSettings({ setItem: () => { throw new Error("quota"); } }, defaultSettings)).toBe(false);
  });

  it("rejects out-of-range coordinates", () => {
    expect(parseSettings({ location: { latitude: 200, longitude: 0 } }).location).toBeNull();
  });
});
