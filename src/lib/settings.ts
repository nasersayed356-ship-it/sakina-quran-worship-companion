import { z } from "zod/v3";
import { notifyLocalDataChanged } from "@/lib/local-events";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";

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

export function loadSettings(storage: Pick<Storage, "getItem"> | undefined): Settings {
  if (!storage) return defaultSettings;
  try {
    const text = storage.getItem(SETTINGS_STORAGE_KEY);
    return text ? parseSettings(JSON.parse(text)) : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(storage: Pick<Storage, "setItem"> | undefined, settings: Settings): Promise<boolean> {
  if (!storage) return false;
  try {
    return await withLocalDataWriteLock(() => {
      try {
        storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsSchema.parse(settings)));
        notifyLocalDataChanged();
        return true;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

/** Senior mode never shrinks text below 125%, but respects a larger chosen scale. */
export const SENIOR_MIN_SCALE = 1.25;
export function effectiveUiScale(s: Pick<Settings, "uiFontScale" | "seniorMode">) {
  return s.seniorMode ? Math.max(s.uiFontScale, SENIOR_MIN_SCALE) : s.uiFontScale;
}
