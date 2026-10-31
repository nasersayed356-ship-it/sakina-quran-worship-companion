import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarCheck, Clock, Mic } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useSettings } from "@/hooks/use-settings";
import { validateQuran } from "@/lib/quran";
import { loadReading, type ReadingState } from "@/lib/quran-storage";
import { loadReviewList, type ReviewItem } from "@/lib/memorization";
import { formatCountdown, formatTime, khatmaDayIndex, khatmaPortions, loadKhatma, nextPrayer, PRAYER_NAMES, type KhatmaPlan } from "@/lib/worship";

const quranQuery = { queryKey: ["quran", "tanzil-uthmani-1.1"], queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default), staleTime: Infinity };

function Tile({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-5 text-primary" aria-hidden />{title}</h3>
      <div className="text-sm leading-7">{children}</div>
    </div>
  );
}

const linkCls = "font-medium text-primary underline-offset-4 hover:underline";

/** Today's summary built only from data already saved on this device. */
export function DailyCompanion() {
  const { settings } = useSettings();
  const [now, setNow] = useState<Date | null>(null);
  const [local, setLocal] = useState<{ reading: ReadingState; khatma: KhatmaPlan | null; review: ReviewItem[] } | null>(null);
  const { data } = useQuery(quranQuery);

  useEffect(() => {
    setNow(new Date());
    setLocal({ reading: loadReading(localStorage), khatma: loadKhatma(localStorage), review: loadReviewList(localStorage) });
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  if (!now || !local) return <p role="status" className="text-sm text-muted-foreground">جارٍ تجهيز رفيقك اليومي…</p>;

  const name = (s: number) => data?.surahs[s - 1]?.name ?? `سورة ${s.toLocaleString("ar")}`;
  const next = settings.location ? nextPrayer(settings.location, now, settings) : null;
  const idx = local.khatma ? khatmaDayIndex(local.khatma, now) : null;
  const portion = data && local.khatma && idx !== null ? khatmaPortions(data.surahs.map((s) => s.count), local.khatma.days)[idx] : null;
  const pending = local.review.filter((r) => r.status === "needs-review");
  const review = pending[0];

  return (
    <section aria-labelledby="daily-title" className="space-y-3">
      <h2 id="daily-title" className="text-lg font-semibold">رفيقي اليومي في سكينة</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Tile icon={Clock} title="الصلاة القادمة">
          {next ? (
            <p><span className="font-display text-xl">{PRAYER_NAMES[next.key]}</span> — {formatTime(next.time)}<br />بعد {formatCountdown(next.time.getTime() - now.getTime())}</p>
          ) : (
            <p>حدّد موقعك لعرض المواقيت. <Link to="/settings" className={linkCls}>الإعدادات</Link></p>
          )}
        </Tile>
        <Tile icon={CalendarCheck} title="ورد الختمة اليوم">
          {!local.khatma ? (
            <p>لا توجد خطة ختمة. <Link to="/khatma" className={linkCls}>أنشئ خطة</Link></p>
          ) : idx === null ? (
            <p>اليوم خارج مدة خطتك. <Link to="/khatma" className={linkCls}>راجع الخطة</Link></p>
          ) : !portion ? (
            <p>جارٍ تحميل الورد…</p>
          ) : (
            <p>
              اليوم {(idx + 1).toLocaleString("ar")} من {local.khatma.days.toLocaleString("ar")}{local.khatma.done.includes(idx) ? " ✓ أُنجز" : ""}<br />
              <Link to="/quran" search={{ surah: portion.from.surah, ayah: portion.from.ayah }} className={linkCls}>
                من {name(portion.from.surah)} {portion.from.ayah.toLocaleString("ar")} إلى {name(portion.to.surah)} {portion.to.ayah.toLocaleString("ar")}
              </Link>
            </p>
          )}
        </Tile>
        <Tile icon={BookOpen} title="متابعة القراءة">
          {local.reading.last ? (
            <Link to="/quran" search={{ surah: local.reading.last.surah, ayah: local.reading.last.ayah }} className={linkCls}>
              {name(local.reading.last.surah)} — الآية {local.reading.last.ayah.toLocaleString("ar")}
            </Link>
          ) : (
            <p>لم تبدأ القراءة بعد. <Link to="/quran" className={linkCls}>افتح المصحف</Link></p>
          )}
        </Tile>
        <Tile icon={Mic} title="مراجعة الحفظ">
          {review ? (
            <p>
              <Link to="/quran" search={{ surah: review.surah, ayah: review.from }} className={linkCls}>
                {review.surahName} ({review.from.toLocaleString("ar")}–{review.to.toLocaleString("ar")})
              </Link>
              {pending.length > 1 && <><br />و{(pending.length - 1).toLocaleString("ar")} مقاطع أخرى بانتظار المراجعة</>}
            </p>
          ) : (
            <p>لا مقاطع بانتظار المراجعة. <Link to="/memorization" className={linkCls}>التسميع والحفظ</Link></p>
          )}
        </Tile>
      </div>
    </section>
  );
}
