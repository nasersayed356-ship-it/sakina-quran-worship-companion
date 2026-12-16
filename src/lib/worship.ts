import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, SunnahTimes, type CalculationParameters } from "adhan";
import { z } from "zod";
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
const khatmaSchema = z.object({
  days: z.number().int().min(1).max(365),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year!, month! - 1, day!);
    return date.getFullYear() === year && date.getMonth() === month! - 1 && date.getDate() === day;
  }, "Invalid calendar date"),
  done: z.array(z.number().int().min(0)).max(365).superRefine((days, ctx) => {
    if (new Set(days).size !== days.length) ctx.addIssue({ code: "custom", message: "Duplicate completed day" });
  }),
}).superRefine((plan, ctx) => {
  if (plan.done.some((day) => day >= plan.days)) ctx.addIssue({ code: "custom", message: "Completed day exceeds plan" });
});
export type KhatmaPlan = z.infer<typeof khatmaSchema>;
export type KhatmaLoadStatus = "missing" | "ok" | "corrupt" | "unavailable";
export type KhatmaLoadResult = { plan: KhatmaPlan | null; status: KhatmaLoadStatus };

export function loadKhatmaWithStatus(storage: Pick<Storage, "getItem">): KhatmaLoadResult {
  let raw: string | null;
  try { raw = storage.getItem(KHATMA_KEY); } catch { return { plan: null, status: "unavailable" }; }
  if (raw === null) return { plan: null, status: "missing" };
  try {
    const result = khatmaSchema.safeParse(JSON.parse(raw));
    return result.success ? { plan: result.data, status: "ok" } : { plan: null, status: "corrupt" };
  } catch {
    return { plan: null, status: "corrupt" };
  }
}

export function loadKhatma(storage: Pick<Storage, "getItem">): KhatmaPlan | null {
  return loadKhatmaWithStatus(storage).plan;
}

export function saveKhatma(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">, plan: KhatmaPlan | null) {
  try {
    // Do not replace or delete an existing plan that cannot be read and validated.
    const raw = storage.getItem(KHATMA_KEY);
    if (raw !== null && !khatmaSchema.safeParse(JSON.parse(raw)).success) return false;
    if (plan) storage.setItem(KHATMA_KEY, JSON.stringify(khatmaSchema.parse(plan)));
    else storage.removeItem(KHATMA_KEY);
    return true;
  } catch { return false; }
}

// ---- Tasbih counters ----
export const TASBIH_KEY = "sakina.tasbih.v1";
const tasbihSchema = z.record(z.string(), z.number().int().min(0));
export type TasbihLoadStatus = "missing" | "ok" | "corrupt" | "unavailable";
export type TasbihLoadResult = { counts: Record<string, number>; status: TasbihLoadStatus };
export function loadTasbihWithStatus(storage: Pick<Storage, "getItem">): TasbihLoadResult {
  let raw: string | null;
  try { raw = storage.getItem(TASBIH_KEY); } catch { return { counts: {}, status: "unavailable" }; }
  if (raw === null) return { counts: {}, status: "missing" };
  try {
    const result = tasbihSchema.safeParse(JSON.parse(raw));
    return result.success ? { counts: result.data, status: "ok" } : { counts: {}, status: "corrupt" };
  } catch { return { counts: {}, status: "corrupt" }; }
}
export function loadTasbih(storage: Pick<Storage, "getItem">): Record<string, number> {
  return loadTasbihWithStatus(storage).counts;
}
export function saveTasbih(storage: Pick<Storage, "getItem" | "setItem">, counts: Record<string, number>) {
  try {
    const existing = loadTasbihWithStatus(storage);
    if (existing.status !== "missing" && existing.status !== "ok") return false;
    storage.setItem(TASBIH_KEY, JSON.stringify(tasbihSchema.parse(counts)));
    return true;
  } catch { return false; }
}

// Sahih Muslim 597a: 33 tasbih + 33 tahmid + 33 takbir, then the completion dhikr.
export const POST_PRAYER_ADHKAR = [
  { id: "subhan", text: "سُبْحَانَ اللَّهِ", target: 33 },
  { id: "hamd", text: "الْحَمْدُ لِلَّهِ", target: 33 },
  { id: "akbar", text: "اللَّهُ أَكْبَرُ", target: 33 },
  { id: "tahlil", text: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", target: 1 },
] as const;

/** Day index of a khatma plan for `today` (local dates), or null if not started / finished period. */
export function khatmaDayIndex(plan: Pick<KhatmaPlan, "start" | "days">, today: Date): number | null {
  const [y, m, d] = plan.start.split("-").map(Number);
  const start = new Date(y!, m! - 1, d!);
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const idx = Math.round((t.getTime() - start.getTime()) / 86400000);
  return idx >= 0 && idx < plan.days ? idx : null;
}
