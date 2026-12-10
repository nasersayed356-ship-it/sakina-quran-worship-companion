import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { defaultSettings, effectiveUiScale, loadSettingsWithStatus, saveSettingsWhenReadable, type Settings } from "@/lib/settings";

type Ctx = {
  settings: Settings;
  ready: boolean;
  persistenceAvailable: boolean | null;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);
  const [storageReadable, setStorageReadable] = useState<boolean | null>(null);
  const [storageWritable, setStorageWritable] = useState<boolean | null>(null);
  const persistenceAvailable = storageReadable === false || storageWritable === false
    ? false
    : storageReadable === true && storageWritable === true;

  useEffect(() => {
    let storage: Storage | undefined;
    try {
      storage = window.localStorage;
    } catch {
      storage = undefined;
    }
    const loaded = loadSettingsWithStatus(storage);
    setSettings(loaded.settings);
    setStorageReadable(loaded.available);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    let storage: Storage | undefined;
    try {
      storage = window.localStorage;
    } catch {
      storage = undefined;
    }
    const writeResult = saveSettingsWhenReadable(storage, settings, storageReadable);
    if (writeResult !== null) setStorageWritable(writeResult);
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

  return <SettingsContext.Provider value={{ settings, ready, persistenceAvailable, update, reset }}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
