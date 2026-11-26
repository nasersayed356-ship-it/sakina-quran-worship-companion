import { z } from "zod";

/** Versioned key: bump the suffix and add a migration when the shape changes. */
export const SETTINGS_STORAGE_KEY = "sakina.settings.v1";

const contentCategorySchema = z.enum(["quran", "hadith", "adhkar", "benefit"]);
const clockTimeSchema = z.string().regex(/^([01]\\d|2[0-3]):[0-5]\\d$/, "Invalid 24-hour clock time");

export const dailyContentWidgetSchema = z.object({
  /** User preference only; the native desktop runtime must confirm actual availability. */
  enabled: z.boolean().default(false),
  selectedCategories: z.array(contentCategorySchema).max(4).default(["quran"]),
  intervalMinutes: z.number().int().min(5).max(1440).default(60),
  usePerCategoryIntervals: z.boolean().default(false),
  perCategoryIntervals: z.object({
    quran: z.number().int().min(5).max(1440).default(60),
    hadith: z.number().int().min(5).max(1440).default(90),
    adhkar: z.number().int().min(5).max(1440).default(45),
    benefit: z.number().int().min(5).max(1440).default(120),
  }).default({}),
  displayStart: clockTimeSchema.default("08:00"),
  displayEnd: clockTimeSchema.default("22:00"),
  quietHoursEnabled: z.boolean().default(true),
  quietStart: clockTimeSchema.default("22:00"),
  quietEnd: clockTimeSchema.default("07:00"),
  pauseDuringAdhan: z.boolean().default(true),
  offlineOnly: z.boolean().default(true),
  presentationMode: z.enum(["popup", "tray-panel"]).default("popup"),
  snoozeMinutes: z.number().int().min(1).max(180).default(15),
});

export type DailyContentCategory = z.infer<typeof contentCategorySchema>;
export type DailyContentWidgetSettings = z.infer<typeof dailyContentWidgetSchema>;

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
  /** Preferences for the future Windows desktop content widget; not a claim that its runtime exists. */
  dailyContentWidget: dailyContentWidgetSchema.default({}),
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

export function saveSettings(storage: Pick<Storage, "setItem"> | undefined, settings: Settings) {
  if (!storage) return false;
  try {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsSchema.parse(settings)));
    return true;
  } catch {
    return false;
  }
}

/** True when the local clock falls in a half-open interval; equal endpoints mean all day. */
export function isWithinClockWindow(time: string, start: string, end: string): boolean {
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(":").map(Number);
    return (hours ?? 0) * 60 + (minutes ?? 0);
  };
  const current = toMinutes(time);
  const from = toMinutes(start);
  const until = toMinutes(end);
  if (from === until) return true;
  return from < until ? current >= from && current < until : current >= from || current < until;
}

/** Pure eligibility check shared by the UI preview and the future native scheduler. */
export function isContentDisplayAllowed(
  now: Date,
  widget: DailyContentWidgetSettings,
  isAdhanPlaying = false,
): boolean {
  if (!widget.enabled || widget.selectedCategories.length === 0) return false;
  const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  if (!isWithinClockWindow(clock, widget.displayStart, widget.displayEnd)) return false;
  if (
    widget.quietHoursEnabled &&
    widget.quietStart !== widget.quietEnd &&
    isWithinClockWindow(clock, widget.quietStart, widget.quietEnd)
  ) return false;
  if (widget.pauseDuringAdhan && isAdhanPlaying) return false;
  return true;
}

/** Senior mode never shrinks text below 125%, but respects a larger chosen scale. */
export const SENIOR_MIN_SCALE = 1.25;
export function effectiveUiScale(s: Pick<Settings, "uiFontScale" | "seniorMode">) {
  return s.seniorMode ? Math.max(s.uiFontScale, SENIOR_MIN_SCALE) : s.uiFontScale;
}
