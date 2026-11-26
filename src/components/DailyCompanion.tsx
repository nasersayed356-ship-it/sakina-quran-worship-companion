import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarCheck, Clock, HandHeart, Mic, Sparkles } from "lucide-react";
import { adhkarProgressSummary, khatmaProgress, verseOfTheDay } from "@/lib/daily";
import { loadAdhkarProgress } from "@/lib/adhkar";
import { useEffect, useState, type ReactNode } from "react";
import { useSettings } from "@/hooks/use-settings";
import { validateQuran } from "@/lib/quran";
import { loadReading, type ReadingState } from "@/lib/quran-storage";
import { loadReviewList, type ReviewItem } from "@/lib/memorization";
import { LOCAL_DATA_CHANGED_EVENT } from "@/lib/local-events";
import { formatCountdown, formatTime, khatmaDayIndex, khatmaPortions, loadKhatma, nextPrayer, PRAYER_NAMES, type KhatmaPlan } from "@/lib/worship";

const quranQuery = { queryKey: ["quran", "tanzil-uthmani-1.1"], queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default), staleTime: Infinity };

function Tile({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-gold/20 bg-card/75 p-4 text-card-foreground shadow-sm shadow-emerald/5 backdrop-blur-sm">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-5 text-primary" aria-hidden />{title}</h3>
      <div className="text-sm leading-7">{children}</div>
    </div>
  );
}

const linkCls = "font-medium text-primary underline-offset-4 hover:underline";

function localDateKey(date = new Date()) {
  return String(date.getFullYear()) + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

/** Today's summary built only from data already saved on this device. */
export function DailyCompanion() {
  const { settings } = useSettings();
  const [now, setNow] = useState<Date | null>(null);
  const [local, setLocal] = useState<{ reading: ReadingState; khatma: KhatmaPlan | null; review: ReviewItem[]; adhkar: Record<string, number> } | null>(null);
  const { data } = useQuery(quranQuery);

  useEffect(() => {
    const refresh = () => {
      setNow(new Date());
      try {
        setLocal({ reading: loadReading(window.localStorage), khatma: loadKhatma(window.localStorage), review: loadReviewList(window.localStorage), adhkar: loadAdhkarProgress(window.localStorage, localDateKey()) });
      } catch {
        setLocal({ reading: { last: null, bookmarks: [] }, khatma: null, review: [], adhkar: {} });
      }
    };
    refresh();
    const id = setInterval(() => setNow(new Date()), 30000);
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener(LOCAL_DATA_CHANGED_EVENT, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener(LOCAL_DATA_CHANGED_EVENT, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!now || !local) return <p role="status" className="text-sm text-muted-foreground">جارٍ تجهيز رفيقك اليومي…</p>;

  const name = (s: number) => data?.surahs[s - 1]?.name ?? `سورة ${s.toLocaleString("ar-EG-u-nu-arab")}`;
  const next = settings.location ? nextPrayer(settings.location, now, settings) : null;
  const idx = local.khatma ? khatmaDayIndex(local.khatma, now) : null;
  const portion = data && local.khatma && idx !== null ? khatmaPortions(data.surahs.map((s) => s.count), local.khatma.days)[idx] : null;
  const pending = local.review.filter((r) => r.status === "needs-review");
  const review = pending[0];
  const verse = data ? verseOfTheDay(data, now) : null;
  const progress = local.khatma ? khatmaProgress(local.khatma) : null;

  return (
    <section aria-labelledby="daily-title" className="space-y-3">
      <h2 id="daily-title" className="text-lg font-semibold">رفيقي اليومي في سكينة</h2>
      <div className="rounded-2xl border border-gold/40 bg-card/80 p-5 text-card-foreground shadow-sm shadow-emerald/5 backdrop-blur-sm">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-5 text-gold" aria-hidden />آية اليوم</h3>
        {verse ? (
          <>
            <p className="mt-3 font-quran text-foreground" style={{ lineHeight: 2.2 }}>{verse.text}</p>
            <Link to="/quran" search={{ surah: verse.surah, ayah: verse.ayah }} className={`mt-2 inline-block text-sm ${linkCls}`}>
              {verse.surahName} — الآية {verse.ayah.toLocaleString("ar-EG-u-nu-arab")}
            </Link>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground" role="status">جارٍ تحميل الآية من المصحف الموثّق…</p>
        )}
      </div>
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
              اليوم {(idx + 1).toLocaleString("ar-EG-u-nu-arab")} من {local.khatma.days.toLocaleString("ar-EG-u-nu-arab")}{local.khatma.done.includes(idx) ? " ✓ أُنجز" : ""}<br />
              <Link to="/quran" search={{ surah: portion.from.surah, ayah: portion.from.ayah }} className={linkCls}>
                من {name(portion.from.surah)} {portion.from.ayah.toLocaleString("ar-EG-u-nu-arab")} إلى {name(portion.to.surah)} {portion.to.ayah.toLocaleString("ar-EG-u-nu-arab")}
              </Link>
            </p>
          )}
          {progress && (
            <div className="mt-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="تقدم الختمة" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
                <div className="h-full bg-emerald" style={{ width: `${progress.percent}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">أُنجز {progress.done.toLocaleString("ar-EG-u-nu-arab")} من {progress.total.toLocaleString("ar-EG-u-nu-arab")} يومًا ({progress.percent.toLocaleString("ar-EG-u-nu-arab")}٪)</p>
            </div>
          )}
        </Tile>
        <Tile icon={BookOpen} title="متابعة القراءة">
          {local.reading.last ? (
            <Link to="/quran" search={{ surah: local.reading.last.surah, ayah: local.reading.last.ayah }} className={linkCls}>
              {name(local.reading.last.surah)} — الآية {local.reading.last.ayah.toLocaleString("ar-EG-u-nu-arab")}
            </Link>
          ) : (
            <p>لم تبدأ القراءة بعد. <Link to="/quran" className={linkCls}>افتح المصحف</Link></p>
          )}
        </Tile>
        <Tile icon={Mic} title="مراجعة الحفظ">
          {review ? (
            <p>
              <Link to="/quran" search={{ surah: review.surah, ayah: review.from }} className={linkCls}>
                {review.surahName} ({review.from.toLocaleString("ar-EG-u-nu-arab")}–{review.to.toLocaleString("ar-EG-u-nu-arab")})
              </Link>
              {pending.length > 1 && <><br />و{(pending.length - 1).toLocaleString("ar-EG-u-nu-arab")} مقاطع أخرى بانتظار المراجعة</>}
            </p>
          ) : (
            <p>لا مقاطع بانتظار المراجعة. <Link to="/memorization" className={linkCls}>التسميع والحفظ</Link></p>
          )}
        </Tile>
        <Tile icon={HandHeart} title="ذكر ودعاء اليوم">
          {(() => {
            const morning = adhkarProgressSummary(local.adhkar, "morning");
            const evening = adhkarProgressSummary(local.adhkar, "evening");
            return <p>الصباح: {morning.completed.toLocaleString("ar-EG-u-nu-arab")} من {morning.total.toLocaleString("ar-EG-u-nu-arab")} · المساء: {evening.completed.toLocaleString("ar-EG-u-nu-arab")} من {evening.total.toLocaleString("ar-EG-u-nu-arab")}<br /><Link to="/adhkar" className={linkCls}>تابع أذكارك</Link></p>;
          })()}
        </Tile>
      </div>
    </section>
  );
}
