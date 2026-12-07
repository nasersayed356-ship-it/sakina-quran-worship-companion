import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DAILY_ADHKAR, EVENING_DUA, MORNING_DUA, loadDailyAdhkar, saveDailyAdhkar, type AdhkarPeriod } from "@/lib/adhkar";

const card = "rounded-lg border border-border bg-card p-4 space-y-3";
const localDayKey = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export function DailyAdhkarView() {
  const [period, setPeriod] = useState<AdhkarPeriod>("morning");
  const [today, setToday] = useState(localDayKey);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextDay = localDayKey();
      setToday((current) => current === nextDay ? current : nextDay);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setCounts(loadDailyAdhkar(window.localStorage, period));
    setError(false);
  }, [period, today]);

  const update = (id: string, value: number) => {
    if (!counts) return;
    const next = { ...counts, [id]: value };
    setCounts(next);
    setError(!saveDailyAdhkar(window.localStorage, period, next));
  };

  if (!counts) return <p role="status">جارٍ تحميل الأذكار المحفوظة…</p>;

  return <section className="space-y-4" aria-labelledby="daily-adhkar-title">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="daily-adhkar-title" className="text-lg font-semibold">أذكار الصباح والمساء</h2>
      <div className="flex gap-2" role="group" aria-label="اختيار وقت الأذكار">
        <Button size="sm" variant={period === "morning" ? "default" : "outline"} aria-pressed={period === "morning"} onClick={() => setPeriod("morning")}>الصباح</Button>
        <Button size="sm" variant={period === "evening" ? "default" : "outline"} aria-pressed={period === "evening"} onClick={() => setPeriod("evening")}>المساء</Button>
      </div>
    </div>
    {DAILY_ADHKAR.map((item) => {
      const count = counts[item.id] ?? 0;
      const done = count >= item.target;
      return <article key={item.id} className={card}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-semibold">{item.title}</h3>
          <span className="text-xs text-muted-foreground">العدد: {count.toLocaleString("ar-EG-u-nu-arab")} / {item.target.toLocaleString("ar-EG-u-nu-arab")}</span>
        </div>
        <p className="text-sm leading-7 text-muted-foreground">{item.description}</p>
        {item.kind === "quran" ? <div className="flex flex-wrap gap-3 text-sm">
          {item.surahs.map((surah, index) => <Link key={surah} className="text-primary underline" to="/quran" search={{ surah, ayah: 1 }}>{["الإخلاص", "الفلق", "الناس"][index]}</Link>)}
        </div> : <p className="py-2 text-center text-2xl font-display" lang="ar" dir="rtl">{item.text}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{item.source} · <a className="underline" href={item.sourceUrl} target="_blank" rel="noreferrer">المصدر</a></span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => update(item.id, 0)}>إعادة</Button>
            <Button size="sm" onClick={() => update(item.id, Math.min(item.target, count + 1))} disabled={done}>{done ? "اكتمل ✓" : item.id === "three-quls" ? "أتممت السور الثلاث مرة" : "تمت مرة"}</Button>
          </div>
        </div>
      </article>;
    })}
    {period === "morning" && <article className={card}>
      <h3 className="font-semibold">دعاء الصباح</h3>
      <p className="text-sm leading-7 text-muted-foreground">ورد في صحيح مسلم أن النبي ﷺ قال عند الصباح مثل دعاء المساء، مع افتتاحه بذكر الصباح.</p>
      <p className="py-2 text-xl leading-[2.2] font-display" lang="ar" dir="rtl">{MORNING_DUA.text}</p>
      <p className="text-xs leading-6 text-muted-foreground">{MORNING_DUA.source} · {MORNING_DUA.note} · <a className="underline" href={MORNING_DUA.sourceUrl} target="_blank" rel="noreferrer">عرض الحديث</a></p>
    </article>}
    {period === "evening" && <article className={card}>
      <h3 className="font-semibold">ذكر المساء</h3>
      <p className="text-sm leading-7 text-muted-foreground">من دعاء النبي ﷺ إذا أمسى، دون عدد محدد في هذا الحديث.</p>
      <p className="py-2 text-xl leading-[2.2] font-display" lang="ar" dir="rtl">{EVENING_DUA.text}</p>
      <p className="text-xs text-muted-foreground">{EVENING_DUA.source} · <a className="underline" href={EVENING_DUA.sourceUrl} target="_blank" rel="noreferrer">عرض الحديث</a></p>
    </article>}
    {error && <p role="alert" className="text-sm text-destructive">تعذّر حفظ التقدّم على هذا الجهاز.</p>}
    <p className="text-xs leading-6 text-muted-foreground">هذه مجموعة أولية من الأذكار التي تم توثيق نصها ومصدرها. يُضاف المزيد بعد مراجعة الروايات والألفاظ والأعداد، ولا تُنسب صيغة أو فضيلة إلى السنة دون مصدر.</p>
  </section>;
}
