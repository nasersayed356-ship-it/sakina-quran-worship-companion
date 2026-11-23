import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { defaultSettings, effectiveUiScale, loadSettings, saveSettings, type Settings } from "@/lib/settings";

type Ctx = {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setSettings(loadSettings(window.localStorage));
    } catch {
      setSettings(defaultSettings);
      toast.error("تعذّر الوصول إلى الإعدادات المحفوظة على هذا الجهاز");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    void saveSettings(window.localStorage, settings).then((saved) => {
      if (active && !saved) toast.error("تعذّر حفظ الإعدادات على هذا الجهاز؛ ستظل التغييرات مؤقتة");
    }).catch(() => {
      if (active) toast.error("تعذّر حفظ الإعدادات على هذا الجهاز؛ ستظل التغييرات مؤقتة");
    });
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      root.classList.toggle("dark", settings.theme === "dark" || (settings.theme === "system" && mq.matches));
    apply();
    root.style.setProperty("--ui-scale", String(effectiveUiScale(settings)));
    root.classList.toggle("senior", settings.seniorMode);
    root.style.setProperty("--quran-scale", String(settings.quranFontScale));
    mq.addEventListener("change", apply);
    return () => { active = false; mq.removeEventListener("change", apply); };
  }, [settings, ready]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  // Reset display prefs but keep the welcome tour dismissed.
  const reset = useCallback(() => setSettings((s) => ({ ...defaultSettings, onboardingDone: s.onboardingDone })), []);

  return <SettingsContext.Provider value={{ settings, ready, update, reset }}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
