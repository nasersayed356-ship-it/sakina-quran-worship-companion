import type { QuranData } from "./quran";
import { VERIFIED_ADHKAR, type AdhkarPeriod } from "./adhkar";
import type { KhatmaPlan } from "./worship";

/** Local calendar day number, stable for the whole day regardless of time. */
export function localDayNumber(d: Date) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

/** Picks one verse per day from the verified dataset only (never generated). */
export function verseOfTheDay(data: QuranData, d: Date) {
  const total = data.surahs.reduce((n, s) => n + s.count, 0);
  let idx = ((localDayNumber(d) % total) + total) % total;
  for (const surah of data.surahs) {
    if (idx < surah.count) {
      const verse = surah.verses[idx]!;
      return { surah: surah.id, surahName: surah.name, ayah: verse.id, text: verse.text };
    }
    idx -= surah.count;
  }
  throw new Error("unreachable");
}

export function khatmaProgress(plan: Pick<KhatmaPlan, "days" | "done">) {
  const done = new Set(plan.done.filter((d) => d < plan.days)).size;
  return { done, total: plan.days, percent: Math.round((done / plan.days) * 100) };
}


/** Completed morning/evening adhkar count, using only the current verified catalogue. */
export function adhkarProgressSummary(counts: Record<string, number>, period: AdhkarPeriod) {
  const completed = VERIFIED_ADHKAR.filter((item) => (counts[`${period}:${item.id}`] ?? 0) >= item.repeat).length;
  return { completed, total: VERIFIED_ADHKAR.length };
}
