import { useEffect, useMemo, useState } from "react";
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
    if (!hydrated || !date) return;
    try {
      if (!saveAdhkarProgress(window.localStorage, date, counts)) throw new Error("Storage unavailable");
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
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
          أتممت {completed.toLocaleString("ar-EG-u-nu-arab")} من {VERIFIED_ADHKAR.length.toLocaleString("ar-EG-u-nu-arab")} أذكار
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
          return (
            <article key={item.id} className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold">{item.title}</h2>
                {done && <span className="inline-flex items-center gap-1 rounded-full bg-emerald/10 px-2 py-1 text-xs text-emerald"><Check className="size-4" />اكتمل</span>}
              </div>
              <p dir="rtl" lang="ar" className="font-quran text-lg leading-[2.2] text-foreground">{text}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <div className="min-w-0 text-xs leading-6 text-muted-foreground">
                  <p>{item.source}</p>
                  <p>الحكم: {item.grading}</p>\n                  <p>{item.repeatNote ?? `عدد التكرار الوارد: ${item.repeat.toLocaleString("ar-EG-u-nu-arab")}`}</p>
                  <a href={item.referenceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">عرض الحديث والتخريج</a>
                </div>
                <div className="flex items-center gap-2">
                  <span className="min-w-16 text-center text-lg font-semibold tabular-nums" aria-live="polite">{count.toLocaleString("ar-EG-u-nu-arab")} / {item.repeat.toLocaleString("ar-EG-u-nu-arab")}</span>
                  <Button onClick={() => increment(item.id, item.repeat)} disabled={done} aria-label={`زيادة عداد ${item.title}`}>تسبيح</Button>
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
