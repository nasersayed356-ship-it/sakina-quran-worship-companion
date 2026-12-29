import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { defaultSettings, effectiveUiScale, parseSettings, saveSettings, SETTINGS_STORAGE_KEY, settingsSchema, type Settings } from "@/lib/settings";

type Ctx = {
  settings: Settings;
  ready: boolean;
  storageAvailable: boolean;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const [storageReadable, setStorageReadable] = useState(false);

  useEffect(() => {
    try {
      const storage = window.localStorage;
      const raw = storage.getItem(SETTINGS_STORAGE_KEY);
      const parsed: unknown = raw === null ? null : JSON.parse(raw);
      // Do not silently replace an unreadable/corrupt saved value with defaults.
      if (raw !== null && (!parsed || typeof parsed !== "object" || Array.isArray(parsed))) {
        throw new Error("Stored settings are not a valid object");
      }
      // An unknown key may belong to a newer app version. Do not let this
      // version's schema strip it on the next save.
      if (
        raw !== null &&
        Object.keys(parsed as Record<string, unknown>).some(
          (key) => !Object.prototype.hasOwnProperty.call(settingsSchema.shape, key),
        )
      ) {
        throw new Error("Stored settings contain fields from an unknown schema version");
      }
      setSettings(raw === null ? defaultSettings : parseSettings(parsed));
      setStorageReadable(true);
      setStorageAvailable(true);
    } catch {
      setStorageReadable(false);
      setStorageAvailable(false);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && storageReadable) {
      let saved = false;
      try { saved = saveSettings(window.localStorage, settings); } catch { /* storage unavailable */ }
      setStorageAvailable(saved);
    }
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      root.classList.toggle("dark", settings.theme === "dark" || (settings.theme === "system" && mq.matches));
    apply();
    root.style.setProperty("--ui-scale", String(effectiveUiScale(settings)));
    root.classList.toggle("senior", settings.seniorMode);
    root.style.setProperty("--quran-scale", String(settings.quranFontScale));
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings, ready, storageReadable]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  // Reset display prefs but keep the welcome tour dismissed.
  const reset = useCallback(() => setSettings((s) => ({ ...defaultSettings, onboardingDone: s.onboardingDone })), []);

  return <SettingsContext.Provider value={{ settings, ready, storageAvailable, update, reset }}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
