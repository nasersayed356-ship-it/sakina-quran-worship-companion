import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "sakina.adhkar.waking.v1";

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

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function readDone(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    const record = value as { date?: unknown; done?: unknown };
    if (record.date !== todayKey() || !Array.isArray(record.done)) return [];
    return record.done.filter((id): id is string => typeof id === "string" && ITEMS.some((item) => item.id === id));
  } catch {
    return [];
  }
}

export function WakingAdhkar() {
  const [done, setDone] = useState<string[]>([]);
  const [storageWarning, setStorageWarning] = useState(false);

  useEffect(() => {
    const refreshForCurrentDay = () => setDone(readDone());
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshForCurrentDay();
    };

    refreshForCurrentDay();
    window.addEventListener("focus", refreshForCurrentDay);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshFromAnotherTab = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) refreshForCurrentDay();
    };
    window.addEventListener("storage", refreshFromAnotherTab);
    return () => {
      window.removeEventListener("focus", refreshForCurrentDay);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("storage", refreshFromAnotherTab);
    };
  }, []);

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
    setDone(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: todayKey(), done: next }));
      setStorageWarning(false);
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
              <Button size="sm" variant={completed ? "secondary" : "outline"} aria-pressed={completed} onClick={() => toggle(item.id)}>
                {completed ? "تمّ الذكر ✓" : "تحديد كمكتمل"}
              </Button>
            </div>
            <p dir="rtl" lang="ar" className="font-quran text-xl leading-[2.2]">{item.text}</p>
            <p className="text-xs leading-6 text-muted-foreground">التخريج: {item.source}</p>
          </article>
        );
      })}

      {storageWarning && <p role="alert" className="text-sm text-destructive">تعذّر حفظ التقدم على هذا الجهاز؛ سيظل ظاهرًا خلال الجلسة الحالية فقط.</p>}
      <p className="text-xs leading-6 text-muted-foreground">يُحفظ إنجازك محليًا على هذا الجهاز، ويتجدد سجل الإنجاز تلقائيًا مع بداية يوم جديد. هذه بداية موثقة للقسم وليست كامل أبواب الأذكار.</p>
    </section>
  );
}
