import { useEffect, useMemo, useState } from "react";
import { validateQuran, type QuranData } from "@/lib/quran";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadAdhkarProgress, saveAdhkarProgress, VERIFIED_ADHKAR, type AdhkarPeriod } from "@/lib/adhkar";

function localDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}


export function AdhkarCollection() {
  const [period, setPeriod] = useState<AdhkarPeriod>("morning");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [date, setDate] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [quranData, setQuranData] = useState<QuranData | null>(null);
  const [quranLoadFailed, setQuranLoadFailed] = useState(false);

  useEffect(() => {
    const today = localDateKey();
    setDate(today);
    try {
      setCounts(loadAdhkarProgress(window.localStorage, today));
    } catch {
      setStorageAvailable(false);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    let active = true;
    void import("@/data/quran/quran.json")
      .then((module) => {
        if (active) setQuranData(validateQuran(module.default));
      })
      .catch(() => {
        if (active) setQuranLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !date) return;
    let active = true;
    void saveAdhkarProgress(window.localStorage, date, counts).then((saved) => {
      if (active) setStorageAvailable(saved);
    }).catch(() => {
      if (active) setStorageAvailable(false);
    });
    return () => { active = false; };
  }, [counts, date, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const refreshForNewDay = () => {
      const today = localDateKey();
      if (today === date) return;
      try {
        setCounts(loadAdhkarProgress(window.localStorage, today));
        setStorageAvailable(true);
      } catch {
        setCounts({});
        setStorageAvailable(false);
      }
      setDate(today);
    };
    window.addEventListener("focus", refreshForNewDay);
    document.addEventListener("visibilitychange", refreshForNewDay);
    return () => {
      window.removeEventListener("focus", refreshForNewDay);
      document.removeEventListener("visibilitychange", refreshForNewDay);
    };
  }, [date, hydrated]);

  const completed = useMemo(
    () => VERIFIED_ADHKAR.filter((item) => (counts[`${period}:${item.id}`] ?? 0) >= item.repeat).length,
    [counts, period],
  );

  const increment = (id: string, max: number) => {
    setCounts((previous) => {
      const key = `${period}:${id}`;
      return { ...previous, [key]: Math.min(max, (previous[key] ?? 0) + 1) };
    });
  };

  const reset = (id: string) => {
    setCounts((previous) => {
      const next = { ...previous };
      delete next[`${period}:${id}`];
      return next;
    });
  };

  return (
    <section className="space-y-4" aria-label="الأذكار الموثقة">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="group" aria-label="اختيار وقت الأذكار">
          <Button variant={period === "morning" ? "default" : "outline"} aria-pressed={period === "morning"} onClick={() => setPeriod("morning")}>أذكار الصباح</Button>
          <Button variant={period === "evening" ? "default" : "outline"} aria-pressed={period === "evening"} onClick={() => setPeriod("evening")}>أذكار المساء</Button>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          تابعت {completed.toLocaleString("ar-EG-u-nu-arab")} من {VERIFIED_ADHKAR.length.toLocaleString("ar-EG-u-nu-arab")} أذكار
        </p>
      </div>

      {!storageAvailable && <p role="status" className="text-sm text-muted-foreground">تعذّر حفظ تقدم العدّاد؛ سيبقى متاحًا خلال هذه الجلسة فقط.</p>}
      <p className="text-xs leading-6 text-muted-foreground">
        هذه مجموعة أولية منتقاة من الأحاديث المقبولة في المصادر المشار إليها، وليست حصرًا لجميع الأذكار. يُعرض نص الذكر ومرجعه ودرجته دون إضافة صيغ أو أعداد غير مثبتة في المرجع.
      </p>

      <div className="space-y-3">
        {VERIFIED_ADHKAR.map((item) => {
          const count = counts[`${period}:${item.id}`] ?? 0;
          const done = count >= item.repeat;
          const text = period === "morning" ? item.morningText : item.eveningText;
          const quranSurahs = item.quranSurahs?.flatMap((id) => { const surah = quranData?.surahs[id - 1]; return surah ? [surah] : []; });
          return (
            <article key={item.id} className="space-y-3 rounded-2xl border border-gold/20 bg-card/75 p-4 shadow-sm shadow-emerald/5 backdrop-blur-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold">{item.title}</h2>
                {done && <span className="inline-flex items-center gap-1 rounded-full bg-emerald/10 px-2 py-1 text-xs text-emerald"><Check className="size-4" />{item.repeatNote ? "تمت المتابعة" : "اكتمل"}</span>}
              </div>
              {item.quranSurahs ? (
                <div className="space-y-4">
                  {!quranData && !quranLoadFailed && <p role="status" className="text-sm text-muted-foreground">جارٍ تحميل نص السور من مصدر المصحف المعتمد…</p>}
                  {quranLoadFailed && <p role="alert" className="text-sm text-destructive">تعذّر تحميل نص المصحف؛ لم يُعرض نص بديل.</p>}
                  {quranSurahs?.map((surah) => (
                    <section key={surah.id} className="space-y-2">
                      <h3 className="text-sm font-semibold text-primary">{surah.name}</h3>
                      <p dir="rtl" lang="ar" className="font-quran text-lg leading-[2.2] text-foreground">
                        {surah.bismillah && <span>{surah.bismillah} </span>}
                        {surah.verses.map((verse) => <span key={verse.id}>{verse.text} <span aria-label={`الآية ${verse.id}`}>﴿{verse.id}﴾</span>{" "}</span>)}
                      </p>
                    </section>
                  ))}
                  <p className="text-xs text-muted-foreground">النص من بيانات المصحف المعتمدة داخل سكينة دون إعادة كتابة أو تعديل.</p>
                </div>
              ) : (
                <p dir="rtl" lang="ar" className="font-quran text-lg leading-[2.2] text-foreground">{text}</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gold/20 pt-3">
                <div className="min-w-0 text-xs leading-6 text-muted-foreground">
                  <p>{item.source}</p>
                  <p>الحكم: {item.grading}</p>
                  <p>{item.repeatNote ?? `عدد التكرار الوارد: ${item.repeat.toLocaleString("ar-EG-u-nu-arab")}`}</p>
                  <a href={item.referenceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">عرض الحديث والتخريج</a>
                </div>
                <div className="flex items-center gap-2">
                  {item.repeatNote ? (
                    <span className="min-w-24 text-center text-sm font-medium" aria-live="polite">{done ? "تمت المتابعة" : "لم تُسجل بعد"}</span>
                  ) : (
                    <span className="min-w-16 text-center text-lg font-semibold tabular-nums" aria-live="polite">{count.toLocaleString("ar-EG-u-nu-arab")} / {item.repeat.toLocaleString("ar-EG-u-nu-arab")}</span>
                  )}
                  <Button className="min-h-11" onClick={() => increment(item.id, item.repeat)} disabled={done} aria-label={item.repeatNote ? `تسجيل متابعة ${item.title}` : `احتساب مرة من ${item.title}`}>{item.repeatNote ? "تسجيل المتابعة" : "احتساب مرة"}</Button>
                  <Button variant="ghost" size="icon" onClick={() => reset(item.id)} aria-label={`إعادة عداد ${item.title}`} title="إعادة العداد"><RotateCcw /></Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
