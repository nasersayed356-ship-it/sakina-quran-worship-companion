import { notifyLocalDataChanged } from "@/lib/local-events";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";

export type AdhkarPeriod = "morning" | "evening";

export type VerifiedDhikr = {
  id: string;
  title: string;
  morningText?: string;
  eveningText?: string;
  quranSurahs?: number[];
  repeat: number;
  source: string;
  grading: string;
  referenceUrl: string;
  repeatNote?: string;
};

export const VERIFIED_ADHKAR: VerifiedDhikr[] = [
  {
    id: "sayyid-al-istighfar",
    title: "سيّد الاستغفار",
    morningText: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي؛ فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",
    eveningText: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي؛ فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",
    repeat: 1,
    source: "صحيح البخاري، حديث 6306",
    grading: "صحيح",
    referenceUrl: "https://sunnah.com/bukhari:6306",
  },
  {
    id: "subhan-allah-wa-bihamdih",
    title: "التسبيح والتحميد",
    morningText: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    eveningText: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    repeat: 100,
    source: "صحيح مسلم، حديث 2692",
    grading: "صحيح",
    referenceUrl: "https://sunnah.com/muslim:2692",
  },
  {
    id: "bismillah-alladhi",
    title: "ذكر الحفظ باسم الله",
    morningText: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    eveningText: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    repeat: 3,
    source: "سنن أبي داود 5088، وجامع الترمذي 3388، وسنن ابن ماجه 3869",
    grading: "صححه ابن باز",
    referenceUrl: "https://dorar.net/h/fK2B9lAF/osoul",
  },
  {
    id: "allahumma-bika",
    title: "دعاء افتتاح اليوم والمساء",
    morningText: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ.",
    eveningText: "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ.",
    repeat: 1,
    source: "سنن أبي داود 5068، وجامع الترمذي 3391",
    grading: "صحيح عند الألباني؛ وصحح إسناده شعيب الأرناؤوط",
    referenceUrl: "https://dorar.net/h/Mk8kvN4p/osoul",
  },
  {
    id: "allahumma-asbahna-wa-amsayna",
    title: "أصبحنا وأمسى الملك لله",
    morningText: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.",
    eveningText: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.",
    repeat: 1,
    source: "صحيح مسلم، حديث 2723",
    grading: "صحيح",
    referenceUrl: "https://sunnah.com/muslim:2723",
    repeatNote: "لم يرد في هذه الرواية عدد تكرار محدد؛ يظهر العداد مرة واحدة لتنظيم المتابعة فقط، وليس تحديدًا لعدد تعبدي.",
  },
  {
    id: "al-ikhlas-al-falaq-an-nas",
    title: "سور الإخلاص والفلق والناس",
    quranSurahs: [112, 113, 114],
    repeat: 3,
    source: "جامع الترمذي، حديث 3575؛ رياض الصالحين، حديث 1456",
    grading: "حسن صحيح عند الترمذي",
    referenceUrl: "https://sunnah.com/tirmidhi:3575",
  },
];

export const ADHKAR_PROGRESS_STORAGE_KEY = "sakina.adhkar.progress.v1";

/** Returns a local calendar date key (not a UTC date) for daily progress. */
export function localDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function loadAdhkarProgress(
  storage: Pick<Storage, "getItem">,
  date: string,
): Record<string, number> {
  try {
    const raw = storage.getItem(ADHKAR_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const record = parsed as { date?: unknown; counts?: unknown };
    if (record.date !== date || !record.counts || typeof record.counts !== "object") return {};
    const saved = record.counts as Record<string, unknown>;
    return Object.fromEntries(
      VERIFIED_ADHKAR.flatMap((item) =>
        (["morning", "evening"] as const).map((period) => {
          const key = `${period}:${item.id}`;
          const value = saved[key];
          return [key, Number.isInteger(value) ? Math.max(0, Math.min(item.repeat, value as number)) : 0];
        }),
      ),
    );
  } catch {
    return {};
  }
}

export async function saveAdhkarProgress(
  storage: Pick<Storage, "setItem">,
  date: string,
  counts: Record<string, number>,
): Promise<boolean> {
  try {
    return await withLocalDataWriteLock(() => {
      try {
        const safeCounts = Object.fromEntries(
        VERIFIED_ADHKAR.flatMap((item) =>
          (["morning", "evening"] as const).map((period) => {
            const key = `${period}:${item.id}`;
            const value = counts[key];
            return [key, typeof value === "number" && Number.isFinite(value) && Number.isInteger(value) ? Math.max(0, Math.min(item.repeat, value)) : 0];
          }),
        ),
      );
        storage.setItem(ADHKAR_PROGRESS_STORAGE_KEY, JSON.stringify({ date, counts: safeCounts }));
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
