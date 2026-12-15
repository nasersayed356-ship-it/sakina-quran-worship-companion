import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { WAKING_ADHKAR_STORAGE_KEY, wakingAdhkarProgressSchema } from "@/lib/waking-adhkar";

const ITEMS = [
  {
    id: "wake-1",
    text: "الحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا، وَإِلَيْهِ النُّشُورُ.",
    source: "البخاري (6314)، ومسلم (2711)",
  },
  {
    id: "wake-2",
    text: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ، رَبِّ اغْفِرْ لِي.",
    source: "ابن ماجه (3878)؛ وانظر صحيح ابن ماجه (2/335)",
  },
  {
    id: "wake-3",
    text: "الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ.",
    source: "الترمذي (3401)، وانظر صحيح الترمذي (3/144)",
  },
] as const;

const WAKING_QURAN_PASSAGE = [
  { id: 190, text: "إِنَّ فِى خَلْقِ ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضِ وَٱخْتِلَـٰفِ ٱلَّيْلِ وَٱلنَّهَارِ لَـَٔايَـٰتٍ لِّأُو۟لِى ٱلْأَلْبَـٰبِ" },
  { id: 191, text: "ٱلَّذِينَ يَذْكُرُونَ ٱللَّهَ قِيَـٰمًا وَقُعُودًا وَعَلَىٰ جُنُوبِهِمْ وَيَتَفَكَّرُونَ فِى خَلْقِ ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضِ رَبَّنَا مَا خَلَقْتَ هَـٰذَا بَـٰطِلًا سُبْحَـٰنَكَ فَقِنَا عَذَابَ ٱلنَّارِ" },
  { id: 192, text: "رَبَّنَآ إِنَّكَ مَن تُدْخِلِ ٱلنَّارَ فَقَدْ أَخْزَيْتَهُۥ ۖ وَمَا لِلظَّـٰلِمِينَ مِنْ أَنصَارٍ" },
  { id: 193, text: "رَّبَّنَآ إِنَّنَا سَمِعْنَا مُنَادِيًا يُنَادِى لِلْإِيمَـٰنِ أَنْ ءَامِنُوا۟ بِرَبِّكُمْ فَـَٔامَنَّا ۚ رَبَّنَا فَٱغْفِرْ لَنَا ذُنُوبَنَا وَكَفِّرْ عَنَّا سَيِّـَٔاتِنَا وَتَوَفَّنَا مَعَ ٱلْأَبْرَارِ" },
  { id: 194, text: "رَبَّنَا وَءَاتِنَا مَا وَعَدتَّنَا عَلَىٰ رُسُلِكَ وَلَا تُخْزِنَا يَوْمَ ٱلْقِيَـٰمَةِ ۗ إِنَّكَ لَا تُخْلِفُ ٱلْمِيعَادَ" },
  { id: 195, text: "فَٱسْتَجَابَ لَهُمْ رَبُّهُمْ أَنِّى لَآ أُضِيعُ عَمَلَ عَـٰمِلٍ مِّنكُم مِّن ذَكَرٍ أَوْ أُنثَىٰ ۖ بَعْضُكُم مِّنۢ بَعْضٍ ۖ فَٱلَّذِينَ هَاجَرُوا۟ وَأُخْرِجُوا۟ مِن دِيَـٰرِهِمْ وَأُوذُوا۟ فِى سَبِيلِى وَقَـٰتَلُوا۟ وَقُتِلُوا۟ لَأُكَفِّرَنَّ عَنْهُمْ سَيِّـَٔاتِهِمْ وَلَأُدْخِلَنَّهُمْ جَنَّـٰتٍ تَجْرِى مِن تَحْتِهَا ٱلْأَنْهَـٰرُ ثَوَابًا مِّنْ عِندِ ٱللَّهِ ۗ وَٱللَّهُ عِندَهُۥ حُسْنُ ٱلثَّوَابِ" },
  { id: 196, text: "لَا يَغُرَّنَّكَ تَقَلُّبُ ٱلَّذِينَ كَفَرُوا۟ فِى ٱلْبِلَـٰدِ" },
  { id: 197, text: "مَتَـٰعٌ قَلِيلٌ ثُمَّ مَأْوَىٰهُمْ جَهَنَّمُ ۚ وَبِئْسَ ٱلْمِهَادُ" },
  { id: 198, text: "لَـٰكِنِ ٱلَّذِينَ ٱتَّقَوْا۟ رَبَّهُمْ لَهُمْ جَنَّـٰتٌ تَجْرِى مِن تَحْتِهَا ٱلْأَنْهَـٰرُ خَـٰلِدِينَ فِيهَا نُزُلًا مِّنْ عِندِ ٱللَّهِ ۗ وَمَا عِندَ ٱللَّهِ خَيْرٌ لِّلْأَبْرَارِ" },
  { id: 199, text: "وَإِنَّ مِنْ أَهْلِ ٱلْكِتَـٰبِ لَمَن يُؤْمِنُ بِٱللَّهِ وَمَآ أُنزِلَ إِلَيْكُمْ وَمَآ أُنزِلَ إِلَيْهِمْ خَـٰشِعِينَ لِلَّهِ لَا يَشْتَرُونَ بِـَٔايَـٰتِ ٱللَّهِ ثَمَنًا قَلِيلًا ۗ أُو۟لَـٰٓئِكَ لَهُمْ أَجْرُهُمْ عِندَ رَبِّهِمْ ۗ إِنَّ ٱللَّهَ سَرِيعُ ٱلْحِسَابِ" },
  { id: 200, text: "يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱصْبِرُوا۟ وَصَابِرُوا۟ وَرَابِطُوا۟ وَٱتَّقُوا۟ ٱللَّهَ لَعَلَّكُمْ تُفْلِحُونَ" },
] as const;

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function readProgress(): { done: string[]; invalid: boolean } {
  try {
    const raw = window.localStorage.getItem(WAKING_ADHKAR_STORAGE_KEY);
    if (!raw) return { done: [], invalid: false };
    const parsed = wakingAdhkarProgressSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { done: [], invalid: true };
    return { done: parsed.data.date === todayKey() ? parsed.data.done : [], invalid: false };
  } catch {
    return { done: [], invalid: true };
  }
}

export function WakingAdhkar() {
  const [done, setDone] = useState<string[]>([]);
  const [storageWarning, setStorageWarning] = useState(false);\n  const [invalidStoredProgress, setInvalidStoredProgress] = useState(false);

  useEffect(() => {
    const refreshForCurrentDay = () => {\n      const progress = readProgress();\n      setDone(progress.done);\n      setInvalidStoredProgress(progress.invalid);\n    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshForCurrentDay();
    };

    refreshForCurrentDay();
    window.addEventListener("focus", refreshForCurrentDay);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    // Refresh at local midnight even if the page remains open and untouched.
    let midnightTimer: ReturnType<typeof window.setTimeout> | undefined;
    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 0);
      midnightTimer = window.setTimeout(() => {
        refreshForCurrentDay();
        scheduleMidnightRefresh();
      }, Math.max(1, nextMidnight.getTime() - now.getTime()));
    };
    scheduleMidnightRefresh();

    const refreshFromAnotherTab = (event: StorageEvent) => {
      if (event.key === WAKING_ADHKAR_STORAGE_KEY || event.key === null) refreshForCurrentDay();
    };
    window.addEventListener("storage", refreshFromAnotherTab);
    return () => {
      window.removeEventListener("focus", refreshForCurrentDay);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      if (midnightTimer !== undefined) window.clearTimeout(midnightTimer);
      window.removeEventListener("storage", refreshFromAnotherTab);
    };
  }, []);

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
    setDone(next);
    try {
      window.localStorage.setItem(WAKING_ADHKAR_STORAGE_KEY, JSON.stringify({ date: todayKey(), done: next }));
      setStorageWarning(false);\n      setInvalidStoredProgress(false);
    } catch {
      setStorageWarning(true);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="waking-adhkar-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="waking-adhkar-title" className="text-lg font-semibold">أذكار الاستيقاظ من النوم</h2>
          <p className="text-sm text-muted-foreground">ثلاثة أذكار من حصن المسلم، مع تخريج كل ذكر.</p>
        </div>
        <span
          className="rounded-full bg-secondary px-3 py-1 text-sm tabular-nums"
          role="progressbar"
          aria-label="تقدم أذكار الاستيقاظ"
          aria-valuemin={0}
          aria-valuemax={ITEMS.length}
          aria-valuenow={done.length}
          aria-valuetext={`${done.length.toLocaleString("ar-EG-u-nu-arab")} من ${ITEMS.length.toLocaleString("ar-EG-u-nu-arab")}`}
        >
          {done.length.toLocaleString("ar-EG-u-nu-arab")} / {ITEMS.length.toLocaleString("ar-EG-u-nu-arab")}
        </span>
      </div>

      {ITEMS.map((item, index) => {
        const completed = done.includes(item.id);
        return (
          <article key={item.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-muted-foreground">الذكر { (index + 1).toLocaleString("ar-EG-u-nu-arab") }</span>
              <Button size="sm" variant={completed ? "secondary" : "outline"} aria-pressed={completed} disabled={invalidStoredProgress} onClick={() => toggle(item.id)}>
                {completed ? "تمّ الذكر ✓" : "تحديد كمكتمل"}
              </Button>
            </div>
            <p dir="rtl" lang="ar" className="font-quran text-xl leading-[2.2]">{item.text}</p>
            <p className="text-xs leading-6 text-muted-foreground">التخريج: {item.source}</p>
          </article>
        );
      })}

      <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-labelledby="waking-quran-title">
        <div>
          <h3 id="waking-quran-title" className="text-lg font-semibold">آيات من سورة آل عمران</h3>
          <p className="text-sm text-muted-foreground">الآيات ١٩٠–٢٠٠، كما وردت في باب أذكار الاستيقاظ من حصن المسلم.</p>
        </div>
        <div className="space-y-3" dir="rtl" lang="ar">
          {WAKING_QURAN_PASSAGE.map((verse) => (
            <p key={verse.id} className="font-quran text-xl leading-[2.2]">
              {verse.text} <span className="text-sm text-muted-foreground">۞ {verse.id.toLocaleString("ar-EG-u-nu-arab")}</span>
            </p>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">المصدر: سورة آل عمران، الآيات ١٩٠–٢٠٠. النص مطابق لبيانات المصحف العثماني المعتمدة داخل سكينة.</p>
      </section>

      {invalidStoredProgress && <p role="alert" className="text-sm text-destructive">تعذّر التحقق من سجل الأذكار المحفوظ. أوقفنا التعديل حتى لا نستبدل بياناتك القديمة؛ احتفظ بنسخة من بيانات المتصفح أو استعد نسخة احتياطية سليمة.</p>}\n      {storageWarning && <p role="alert" className="text-sm text-destructive">تعذّر حفظ التقدم على هذا الجهاز؛ سيظل ظاهرًا خلال الجلسة الحالية فقط.</p>}
      <p className="text-xs leading-6 text-muted-foreground">يُحفظ إنجازك محليًا على هذا الجهاز، ويتجدد سجل الإنجاز تلقائيًا مع بداية يوم جديد. هذه بداية موثقة للقسم وليست كامل أبواب الأذكار.</p>
    </section>
  );
}
