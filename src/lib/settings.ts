import { z } from "zod";

/** Versioned key: bump the suffix and add a migration when the shape changes. */
export const SETTINGS_STORAGE_KEY = "sakina.settings.v1";

export const settingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).default("system"),
  uiFontScale: z.number().min(0.85).max(1.4).default(1),
  quranFontScale: z.number().min(0.8).max(2).default(1.2),
  calculationMethod: z
    .enum(["UmmAlQura", "Egyptian", "MuslimWorldLeague", "Karachi", "NorthAmerica", "Dubai"])
    .default("UmmAlQura"),
  madhab: z.enum(["shafi", "hanafi"]).default("shafi"),
  location: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      label: z.string().max(80).optional(),
    })
    .nullable()
    .default(null),
  hijriAdjustment: z.number().int().min(-2).max(2).default(0),
  /** Larger text, bigger touch targets and a simplified menu. */
  seniorMode: z.boolean().default(false),
  /** Set once the optional welcome tour is finished or skipped. */
  onboardingDone: z.boolean().default(false),
});

export type Settings = z.infer<typeof settingsSchema>;

export const defaultSettings: Settings = settingsSchema.parse({});

/** Parse untrusted stored data; invalid fields fall back to defaults individually. */
export function parseSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== "object") return defaultSettings;
  const result: Record<string, unknown> = { ...defaultSettings };
  const shape = settingsSchema.shape;
  for (const key of Object.keys(shape) as (keyof Settings)[]) {
    const field = shape[key].safeParse((raw as Record<string, unknown>)[key]);
    if (field.success) result[key] = field.data;
  }
  return result as Settings;
}

export function loadSettingsWithStatus(storage: Pick<Storage, "getItem"> | undefined): { settings: Settings; available: boolean } {
  if (!storage) return { settings: defaultSettings, available: false };
  try {
    const text = storage.getItem(SETTINGS_STORAGE_KEY);
    return { settings: text ? parseSettings(JSON.parse(text)) : defaultSettings, available: true };
  } catch {
    return { settings: defaultSettings, available: false };
  }
}

export function loadSettings(storage: Pick<Storage, "getItem"> | undefined): Settings {
  return loadSettingsWithStatus(storage).settings;
}

export function saveSettings(storage: Pick<Storage, "setItem"> | undefined, settings: Settings) {
  if (!storage) return false;
  try {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsSchema.parse(settings)));
    return true;
  } catch {
    return false;
  }
}

/** Senior mode never shrinks text below 125%, but respects a larger chosen scale. */
export const SENIOR_MIN_SCALE = 1.25;
export function effectiveUiScale(s: Pick<Settings, "uiFontScale" | "seniorMode">) {
  return s.seniorMode ? Math.max(s.uiFontScale, SENIOR_MIN_SCALE) : s.uiFontScale;
}
/**
 * Do not overwrite local preferences when the initial read failed. A failed
 * read may mean storage is blocked or the saved JSON is damaged; writing
 * defaults in that state could silently erase recoverable user settings.
 * Returns null when persistence is intentionally skipped.
 */
export function saveSettingsWhenReadable(
  storage: Pick<Storage, "setItem"> | undefined,
  settings: Settings,
  readable: boolean | null,
): boolean | null {
  if (readable !== true) return null;
  return saveSettings(storage, settings);
}
