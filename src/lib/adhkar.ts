import { z } from "zod";

export type AdhkarPeriod = "morning" | "evening";

export const DAILY_ADHKAR = [
  {
    id: "three-quls",
    kind: "quran",
    title: "سور الإخلاص والفلق والناس",
    description: "تُقرأ السور الثلاث ثلاث مرات صباحًا ومساءً.",
    surahs: [112, 113, 114],
    target: 3,
    source: "سنن أبي داود 5082",
    sourceUrl: "https://sunnah.com/abudawud:5082",
  },
  {
    id: "subhan-allah-wa-bihamdih",
    kind: "dhikr",
    title: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    description: "مائة مرة صباحًا ومائة مرة مساءً.",
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    target: 100,
    source: "صحيح مسلم 2692",
    sourceUrl: "https://sunnah.com/muslim:2692",
  },
] as const;

const countsSchema = z.object({
  "three-quls": z.number().int().min(0).max(3).optional(),
  "subhan-allah-wa-bihamdih": z.number().int().min(0).max(100).optional(),
}).strict();

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year!, month! - 1, day!);
  return date.getFullYear() === year && date.getMonth() === month! - 1 && date.getDate() === day;
}, "Invalid local date");

const dayProgressSchema = z.object({
  morning: countsSchema.optional(),
  evening: countsSchema.optional(),
}).strict();

export const DAILY_ADHKAR_STORAGE_KEY = "sakina.adhkar.daily.v1";
export const dailyAdhkarProgressSchema = z.record(dateKeySchema, dayProgressSchema).superRefine((progress, context) => {
  if (Object.keys(progress).length > 36500) {
    context.addIssue({ code: "custom", message: "Daily adhkar history is too large" });
  }
});
export type DailyAdhkarProgress = z.infer<typeof dailyAdhkarProgressSchema>;
export type DailyAdhkarStorageStatus = "missing" | "ok" | "corrupt" | "unavailable";
export type DailyAdhkarRead = { counts: Record<string, number>; status: DailyAdhkarStorageStatus };

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function readDailyAdhkarProgress(storage: Pick<Storage, "getItem">): { progress: DailyAdhkarProgress; status: DailyAdhkarStorageStatus } {
  let raw: string | null;
  try {
    raw = storage.getItem(DAILY_ADHKAR_STORAGE_KEY);
  } catch {
    return { progress: {}, status: "unavailable" };
  }
  if (raw === null) return { progress: {}, status: "missing" };
  try {
    const parsed = dailyAdhkarProgressSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? { progress: parsed.data, status: "ok" }
      : { progress: {}, status: "corrupt" };
  } catch {
    return { progress: {}, status: "corrupt" };
  }
}

export function loadDailyAdhkar(
  storage: Pick<Storage, "getItem">,
  period: AdhkarPeriod,
  date = new Date(),
): DailyAdhkarRead {
  const result = readDailyAdhkarProgress(storage);
  if (result.status === "corrupt" || result.status === "unavailable") return { counts: {}, status: result.status };
  return { counts: result.progress[dateKey(date)]?.[period] ?? {}, status: result.status };
}

export function saveDailyAdhkar(
  storage: Pick<Storage, "getItem" | "setItem">,
  period: AdhkarPeriod,
  counts: Record<string, number>,
  date = new Date(),
): boolean {
  const parsedCounts = countsSchema.safeParse(counts);
  if (!parsedCounts.success) return false;
  const current = readDailyAdhkarProgress(storage);
  if (current.status !== "missing" && current.status !== "ok") return false;
  const key = dateKey(date);
  const next: DailyAdhkarProgress = {
    ...current.progress,
    [key]: { ...(current.progress[key] ?? {}), [period]: parsedCounts.data },
  };
  const parsed = dailyAdhkarProgressSchema.safeParse(next);
  if (!parsed.success) return false;
  try {
    storage.setItem(DAILY_ADHKAR_STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

const SHARED_DUA = "الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.";

export const MORNING_DUA = {
  text: `أَصْبَحْنَا وَأَصْبَحَ ${SHARED_DUA}`,
  source: "صحيح مسلم 2723ب",
  sourceUrl: "https://sunnah.com/muslim:2723b",
} as const;

export const EVENING_DUA = {
  text: `أَمْسَيْنَا وَأَمْسَى ${SHARED_DUA}`,
  source: "صحيح مسلم 2723ب",
  sourceUrl: "https://sunnah.com/muslim:2723b",
} as const;
