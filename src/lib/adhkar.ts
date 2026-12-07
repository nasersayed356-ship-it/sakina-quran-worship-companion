import { z } from "zod";

export type AdhkarPeriod = "morning" | "evening";

export const DAILY_ADHKAR = [
  {
    id: "three-quls",
    kind: "quran",
    title: "سور الإخلاص والفلق والناس",
    description: "تُقرأ كل سورة ثلاث مرات صباحًا ومساءً.",
    surahs: [112, 113, 114],
    target: 3,
    source: "سنن أبي داود 5082 — حسن",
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

export const DAILY_ADHKAR_KEY = "sakina.daily-adhkar.v1";

function periodKey(period: AdhkarPeriod) {
  return `${DAILY_ADHKAR_KEY}.${period}`;
}

export function loadDailyAdhkar(storage: Pick<Storage, "getItem">, period: AdhkarPeriod): Record<string, number> {
  try {
    const raw = storage.getItem(periodKey(period));
    if (!raw) return {};
    const parsed = countsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function saveDailyAdhkar(storage: Pick<Storage, "setItem">, period: AdhkarPeriod, counts: Record<string, number>): boolean {
  const parsed = countsSchema.safeParse(counts);
  if (!parsed.success) return false;
  try {
    storage.setItem(periodKey(period), JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}
