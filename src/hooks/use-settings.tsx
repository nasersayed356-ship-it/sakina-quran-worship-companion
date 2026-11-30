import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { defaultSettings, effectiveUiScale, parseSettings, saveSettings, SETTINGS_STORAGE_KEY, type Settings } from "@/lib/settings";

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
      // Do not silently replace an unreadable/corrupt saved value with defaults.
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Stored settings are not a valid object");
        }
      }
      setSettings(raw === null ? defaultSettings : parseSettings(JSON.parse(raw)));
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
