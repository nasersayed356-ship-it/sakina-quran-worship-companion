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

function periodKey(period: AdhkarPeriod, date: Date) {
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return `${DAILY_ADHKAR_KEY}.${day}.${period}`;
}

export function loadDailyAdhkar(storage: Pick<Storage, "getItem">, period: AdhkarPeriod, date = new Date()): Record<string, number> {
  try {
    const raw = storage.getItem(periodKey(period, date));
    if (!raw) return {};
    const parsed = countsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function saveDailyAdhkar(storage: Pick<Storage, "setItem">, period: AdhkarPeriod, counts: Record<string, number>, date = new Date()): boolean {
  const parsed = countsSchema.safeParse(counts);
  if (!parsed.success) return false;
  try {
    storage.setItem(periodKey(period, date), JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}


export const EVENING_DUA = {
  text: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. اللَّهُمَّ أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ وَأَعُوذُ بِكَ مِنْ شَرِّ هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.",
  source: "صحيح مسلم 2723أ",
  sourceUrl: "https://sunnah.com/muslim:2723a",
  countSpecified: false,
} as const;


export const MORNING_DUA = {
  text: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا. رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ. رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.",
  source: "صحيح مسلم 2723ب",
  sourceUrl: "https://sunnah.com/muslim:2723b",
  note: "ورد في الرواية أنه قال عند الصباح مثل ذلك، وافتتحه بقول: أصبحنا وأصبح الملك لله. وفي بعض ألفاظ الدعاء شكّ الراوي.",
  countSpecified: false,
} as const;
