import { notifyLocalDataChanged } from "@/lib/local-events";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";
import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, SunnahTimes, type CalculationParameters } from "adhan";
import { z } from "zod/v3";
import type { Settings } from "@/lib/settings";

type Loc = NonNullable<Settings["location"]>;

export function prayerParams(method: Settings["calculationMethod"], madhab: Settings["madhab"]): CalculationParameters {
  const p = CalculationMethod[method]();
  p.madhab = madhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  return p;
}

export const PRAYER_NAMES = { fajr: "الفجر", sunrise: "الشروق", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" } as const;
export type PrayerKey = keyof typeof PRAYER_NAMES;

export function prayerTimes(loc: Loc, date: Date, s: Pick<Settings, "calculationMethod" | "madhab">) {
  return new PrayerTimes(new Coordinates(loc.latitude, loc.longitude), date, prayerParams(s.calculationMethod, s.madhab));
}

/** Next prayer (skipping sunrise) after `now`, rolling to tomorrow's Fajr after Isha. */
export function nextPrayer(loc: Loc, now: Date, s: Pick<Settings, "calculationMethod" | "madhab">): { key: PrayerKey; time: Date } {
  const t = prayerTimes(loc, now, s);
  for (const key of ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const) if (t[key] > now) return { key, time: t[key] };
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  return { key: "fajr", time: prayerTimes(loc, tomorrow, s).fajr };
}

/** Night between today's Maghrib and tomorrow's Fajr (adhan SunnahTimes). */
export function nightTimes(loc: Loc, date: Date, s: Pick<Settings, "calculationMethod" | "madhab">) {
  const today = prayerTimes(loc, date, s);
  const tomorrow = new Date(date); tomorrow.setDate(date.getDate() + 1);
  const sunnah = new SunnahTimes(today);
  return { maghrib: today.maghrib, midnight: sunnah.middleOfTheNight, lastThird: sunnah.lastThirdOfTheNight, fajr: prayerTimes(loc, tomorrow, s).fajr };
}

export function qiblaBearing(loc: Loc) { return Qibla(new Coordinates(loc.latitude, loc.longitude)); }

/** Normalize a compass heading to [0, 360); reject missing or invalid sensor values. */
export function normalizeHeading(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  return ((value % 360) + 360) % 360;
}

export function formatTime(d: Date) { return d.toLocaleTimeString("ar-EG-u-nu-arab", { hour: "numeric", minute: "2-digit" }); }
export function formatCountdown(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(m / 60).toLocaleString("ar-EG-u-nu-arab")} س ${(m % 60).toLocaleString("ar-EG-u-nu-arab")} د`;
}

// ---- Khatma plan ----
export type VerseRef = { surah: number; ayah: number };
/** Split the whole Quran into `days` contiguous portions of nearly equal verse counts. */
export function khatmaPortions(counts: number[], days: number): { from: VerseRef; to: VerseRef }[] {
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error("عدد الأيام يجب أن يكون بين ١ و٣٦٥");
  const refs: VerseRef[] = [];
  counts.forEach((c, i) => { for (let a = 1; a <= c; a++) refs.push({ surah: i + 1, ayah: a }); });
  const out: { from: VerseRef; to: VerseRef }[] = [];
  for (let d = 0; d < days; d++) {
    const start = Math.round((d * refs.length) / days), end = Math.round(((d + 1) * refs.length) / days) - 1;
    out.push({ from: refs[start]!, to: refs[end]! });
  }
  return out;
}

export const KHATMA_KEY = "sakina.khatma.v1";
export const khatmaSchema = z.object({
  days: z.number().int().min(1).max(365),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, { message: "بيانات الختمة غير مكتملة: تاريخ البداية غير صالح" }),
  done: z.array(z.number().int().min(0)).max(365),
});
export type KhatmaPlan = z.infer<typeof khatmaSchema>;
function normalizeKhatmaPlan(plan: KhatmaPlan): KhatmaPlan {
  return {
    ...plan,
    // Repair duplicate or out-of-range completion markers without discarding the plan.
    done: [...new Set(plan.done.filter((day) => day < plan.days))],
  };
}

export function loadKhatma(storage: Pick<Storage, "getItem">): KhatmaPlan | null {
  try {
    const parsed = khatmaSchema.safeParse(JSON.parse(storage.getItem(KHATMA_KEY) ?? "null"));
    return parsed.success ? normalizeKhatmaPlan(parsed.data) : null;
  } catch { return null; }
}
export async function saveKhatma(storage: Pick<Storage, "setItem" | "removeItem">, plan: KhatmaPlan | null): Promise<boolean> {
  try {
    return await withLocalDataWriteLock(() => {
      try {
        if (plan) storage.setItem(KHATMA_KEY, JSON.stringify(normalizeKhatmaPlan(khatmaSchema.parse(plan))));
        else storage.removeItem(KHATMA_KEY);
        notifyLocalDataChanged();
        return true;
      } catch { return false; }
    });
  } catch { return false; }
}

// ---- Tasbih counters ----
export const TASBIH_KEY = "sakina.tasbih.v1";
export const tasbihSchema = z.record(z.string(), z.number().int().min(0));
export function loadTasbih(storage: Pick<Storage, "getItem">): Record<string, number> {
  try { const r = tasbihSchema.safeParse(JSON.parse(storage.getItem(TASBIH_KEY) ?? "{}")); return r.success ? r.data : {}; } catch { return {}; }
}
export async function saveTasbih(storage: Pick<Storage, "setItem">, counts: Record<string, number>): Promise<boolean> {
  try {
    return await withLocalDataWriteLock(() => {
      try { storage.setItem(TASBIH_KEY, JSON.stringify(tasbihSchema.parse(counts))); notifyLocalDataChanged(); return true; } catch { return false; }
    });
  } catch { return false; }
}

/** Day index of a khatma plan for `today` (local dates), or null if not started / finished period. */
export function khatmaDayIndex(plan: Pick<KhatmaPlan, "start" | "days">, today: Date): number | null {
  const [y, m, d] = plan.start.split("-").map(Number);
  // Compare calendar-day ordinals in UTC to avoid 23/25-hour local days at DST changes.
  const startDay = Date.UTC(y!, m! - 1, d!);
  const todayDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const idx = (todayDay - startDay) / 86400000;
  return idx >= 0 && idx < plan.days ? idx : null;
}
