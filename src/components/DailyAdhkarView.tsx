import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DAILY_ADHKAR, DAILY_ADHKAR_STORAGE_KEY, EVENING_DUA, MORNING_DUA, loadDailyAdhkar, saveDailyAdhkar, type AdhkarPeriod, type DailyAdhkarStorageStatus } from "@/lib/adhkar";

const card = "rounded-lg border border-border bg-card p-4 space-y-3";
const localDayKey = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export function DailyAdhkarView() {
  const [period, setPeriod] = useState<AdhkarPeriod>("morning");
  const [today, setToday] = useState(localDayKey);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [storageStatus, setStorageStatus] = useState<DailyAdhkarStorageStatus | "loading">("loading");
  const [error, setError] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setToday((current) => {
      const next = localDayKey();
      return current === next ? current : next;
    }), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const refresh = () => {
      try {
        const result = loadDailyAdhkar(window.localStorage, period);
        setCounts(result.counts);
        setStorageStatus(result.status);
        setError(false);
      } catch {
        setCounts({});
        setStorageStatus("unavailable");
      }
    };
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === DAILY_ADHKAR_STORAGE_KEY || event.key === null) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [period, today]);

  const update = (id: string, value: number) => {
    const next = { ...counts, [id]: value };
    try {
      if (!saveDailyAdhkar(window.localStorage, period, next)) {
        setError(true);
        return;
      }
      setCounts(next);
      setError(false);
      setStorageStatus("ok");
    } catch {
      setError(true);
    }
  };

  if (storageStatus === "loading") return <p role="status">جارٍ تحميل الأذكار المحفوظة…</p>;
  if (storageStatus === "corrupt" || storageStatus === "unavailable") return (
    <div className={card} role="alert">
      <p className="font-medium">تعذّرت قراءة تقدّم أذكار الصباح والمساء.</p>
      <p className="text-sm text-muted-foreground">{storageStatus === "corrupt" ? "حافظنا على البيانات القديمة ولم نستبدلها بعدّادات فارغة. لا تمسح بيانات الموقع." : "تعذّر الوصول إلى تخزين الجهاز؛ تحقق من إعدادات المتصفح."}</p>
    </div>
  );

  const dua = period === "morning" ? MORNING_DUA : EVENING_DUA;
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
          <span className="text-xs text-muted-foreground">{item.source} · <a className="underline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">المصدر</a></span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => update(item.id, 0)}>إعادة</Button>
            <Button size="sm" onClick={() => update(item.id, Math.min(item.target, count + 1))} disabled={done}>{done ? "اكتمل ✓" : item.id === "three-quls" ? "أتممت السور الثلاث مرة" : "تمت مرة"}</Button>
          </div>
        </div>
      </article>;
    })}
    <article className={card}>
      <h3 className="font-semibold">{period === "morning" ? "دعاء الصباح" : "دعاء المساء"}</h3>
      <p className="text-sm leading-7 text-muted-foreground">ورد في صحيح مسلم عن عبد الله بن مسعود رضي الله عنه، برقم ٢٧٢٣. تُبدّل عبارة الافتتاح بين «أصبحنا وأصبح» و«أمسينا وأمسى».</p>
      <p className="py-2 text-xl leading-[2.2] font-display" lang="ar" dir="rtl">{dua.text}</p>
      <p className="text-xs leading-6 text-muted-foreground">لفظ الرواية يشتمل على قول الراوي «قال أراه قال فيهن»؛ لذا نعرض الدعاء من الرواية ولا نضيف عددًا غير منصوص عليه. <a className="underline" href={dua.sourceUrl} target="_blank" rel="noopener noreferrer">عرض الحديث</a></p>
    </article>
    {error && <p role="alert" className="text-sm text-destructive">تعذّر حفظ التقدّم على هذا الجهاز؛ لم نغيّر البيانات السابقة.</p>}
    <p className="text-xs leading-6 text-muted-foreground">يُحفظ التقدم على هذا الجهاز فقط ولا يتزامن تلقائيًا بين الأجهزة. هذه مجموعة أولية موثقة وليست حصن المسلم كاملًا؛ يُضاف المزيد بعد مراجعة ألفاظ الروايات وأعدادها ودرجاتها.</p>
  </section>;
}
