import { useEffect, useRef, useState } from "react";
import { BookOpen, Bookmark, Copy, Share2, ArrowRight, ArrowLeft, Search, X, WifiOff, Play, Pause } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { useSettings } from "@/hooks/use-settings";
import { adjacentVerse, copyVerseText, formatVerses, searchSurahs, validPosition, type QuranData } from "@/lib/quran";
import { emptyReading, loadReading, saveReading, toggleBookmark, verseKey, type ReadingState, type VersePosition } from "@/lib/quran-storage";
import { cn } from "@/lib/utils";
import { SurahRecitation } from "@/components/SurahRecitation";

import { NumericInput } from "@/components/NumericInput";

const ar = (n: number) => n.toLocaleString("ar-EG-u-nu-arab");

export function QuranReader({ data, focus = null }: { data: QuranData; focus?: VersePosition | null }) {
  const { settings, update } = useSettings();
  const [query, setQuery] = useState("");
  const [reading, setReading] = useState<ReadingState>(emptyReading);
  const [position, setPosition] = useState<VersePosition | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [offline, setOffline] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(35);
  const [jump, setJump] = useState("1");
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("1");
  const readingRef = useRef(reading);

  useEffect(() => {
    let saved: ReadingState = emptyReading;
    try { saved = loadReading(window.localStorage); } catch { setStorageError(true); }
    saved = { last: saved.last && validPosition(data, saved.last) ? saved.last : null, bookmarks: saved.bookmarks.filter((b) => validPosition(data, b)) };
    readingRef.current = saved;
    setReading(saved);
    const start = focus && validPosition(data, focus) ? focus : saved.last;
    if (start) { setPosition(start); setJump(String(start.ayah)); }
    setReady(true);
    setCanShare(typeof navigator.share === "function");
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, [data, focus?.surah, focus?.ayah]);

  useEffect(() => {
    if (!position) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`verse-${verseKey(position)}`)?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [position]);

  // Optional smooth page scrolling for hands-free Quran reading.
  // Manual scrolling/navigation always takes priority over automation.
  useEffect(() => {
    if (!autoScroll) return;
    let frame = 0;
    let previous = 0;
    const tick = (now: number) => {
      if (previous) {
        const elapsed = Math.min(now - previous, 50);
        window.scrollBy(0, (scrollSpeed * elapsed) / 1000);
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
          setAutoScroll(false);
          return;
        }
      }
      previous = now;
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    const pauseForManualScroll = () => setAutoScroll(false);
    const pauseForNavigation = (event: KeyboardEvent) => {
      if (event.altKey && event.key === "ArrowDown") return;
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
        setAutoScroll(false);
      }
    };
    window.addEventListener("wheel", pauseForManualScroll, { passive: true });
    window.addEventListener("touchstart", pauseForManualScroll, { passive: true });
    window.addEventListener("keydown", pauseForNavigation);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("wheel", pauseForManualScroll);
      window.removeEventListener("touchstart", pauseForManualScroll);
      window.removeEventListener("keydown", pauseForNavigation);
    };
  }, [autoScroll, scrollSpeed]);

  useEffect(() => {
    const shortcuts = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowDown") { event.preventDefault(); setAutoScroll(true); }
      if (event.key === "ArrowUp") { event.preventDefault(); setAutoScroll(false); }
    };
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, []);

  // Save the verse nearest the reading viewport, without changing the explicit
  // selection/highlight or forcing scroll position updates while the user reads.
  useEffect(() => {
    if (!ready || !position) return;
    const verses = Array.from(document.querySelectorAll<HTMLElement>("[data-verse]"));
    if (!verses.length || typeof IntersectionObserver === "undefined") return;
    let pending: VersePosition | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const persistVisible = async (updateUi = true) => {
      if (!pending) return;
      const next: ReadingState = { ...readingRef.current, last: pending };
      pending = null;
      readingRef.current = next;
      const saved = await saveReading(window.localStorage, next);
      if (saved) {
        readingRef.current = next;
        if (updateUi) {
          setReading(next);
          setStorageError(false);
        }
      } else if (updateUi) {
        setStorageError(true);
      }
    };
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => {
          const center = window.innerHeight / 2;
          return Math.abs(a.boundingClientRect.top - center) - Math.abs(b.boundingClientRect.top - center);
        })[0];
      const key = visible?.target.getAttribute("data-verse");
      const match = key?.match(/^(\d+):(\d+)$/);
      if (!match) return;
      pending = { surah: Number(match[1]), ayah: Number(match[2]) };
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void persistVisible(); }, 700);
    }, { root: null, rootMargin: "-35% 0px -45% 0px", threshold: 0 });
    verses.forEach((verse) => observer.observe(verse));
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
      void persistVisible(false);
    };
  }, [ready, position?.surah]);

  const persist = async (next: ReadingState): Promise<boolean> => {
    readingRef.current = next;
    setReading(next);
    const ok = await saveReading(window.localStorage, next);
    setStorageError(!ok);
    if (!ok) toast.error("تعذّر الحفظ على الجهاز؛ التغييرات متاحة لهذه الجلسة فقط");
    return ok;
  };
  const open = (p: VersePosition) => {
    if (!validPosition(data, p)) return;
    if (p.surah !== position?.surah) { setSelected([]); setFrom("1"); setTo("1"); }
    setPosition(p); setJump(String(p.ayah));
    void persist({ ...readingRef.current, last: p });
  };
  const surah = position ? data.surahs[position.surah - 1] : undefined;
  const copy = async (ids: number[]) => {
    if (!surah) return;
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await copyVerseText(formatVerses(surah, ids), navigator.clipboard);
      toast.success("تم نسخ الآيات مع اسم السورة وأرقامها");
    } catch { toast.error("تعذّر النسخ؛ تحقق من إذن الحافظة"); }
  };
  const share = async () => {
    if (!surah || !selected.length || !navigator.share) return;
    try { await navigator.share({ title: surah.name, text: formatVerses(surah, selected) }); }
    catch (e) { if (!(e instanceof Error && e.name === "AbortError")) toast.error("تعذّرت المشاركة"); }
  };
  const mark = async (p: VersePosition) => {
    const removing = readingRef.current.bookmarks.some((b) => verseKey(b) === verseKey(p));
    if (await persist(toggleBookmark(readingRef.current, p))) toast.success(removing ? "أُزيلت العلامة" : "حُفظت العلامة على الجهاز");
  };
  const chooseRange = () => {
    const a = Number(from), b = Number(to);
    if (!surah || !Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > surah.count) {
      toast.error("أدخل نطاق آيات صحيحاً"); return;
    }
    setSelected(Array.from({ length: b - a + 1 }, (_, i) => a + i));
  };
  const filtered = searchSurahs(data.surahs, query);
  if (!ready) return <p role="status">جارٍ استعادة موضع القراءة…</p>;

  return (
    <div className="space-y-5">
      {offline && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><WifiOff className="size-4" />أنت غير متصل؛ النص المحمّل متاح في هذه الصفحة.</p>}
      {storageError && <p role="alert" className="text-sm text-destructive">التخزين غير متاح؛ لن تُحفظ العلامات وموضع القراءة بعد إغلاق الصفحة.</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant={!surah && !showBookmarks ? "default" : "outline"} onClick={() => { setPosition(null); setSelected([]); setShowBookmarks(false); }}><BookOpen />فهرس السور</Button>
        <Button variant={showBookmarks ? "default" : "outline"} onClick={() => setShowBookmarks(!showBookmarks)}><Bookmark />العلامات ({ar(reading.bookmarks.length)})</Button>
        {!surah && reading.last && <Button variant="secondary" onClick={() => { if (reading.last) open(reading.last); }}><BookOpen />متابعة القراءة</Button>}
      </div>

      {showBookmarks && <section className="border-y border-border py-4" aria-label="العلامات المحفوظة">
        <h2 className="mb-3 font-semibold">العلامات المحفوظة</h2>
        {!reading.bookmarks.length ? <p className="text-sm text-muted-foreground">لا توجد علامات محفوظة.</p> : <ul className="space-y-2">{reading.bookmarks.map((b) => <li key={verseKey(b)} className="flex items-center justify-between gap-2">
          <Button variant="link" className="h-auto whitespace-normal text-start" onClick={() => { open(b); setShowBookmarks(false); }}>{data.surahs[b.surah - 1]?.name} · الآية {ar(b.ayah)}</Button>
          <Button variant="ghost" size="icon" title="إزالة العلامة" aria-label={`إزالة العلامة ${ar(b.surah)}:${ar(b.ayah)}`} onClick={() => mark(b)}><X /></Button>
        </li>)}</ul>}
      </section>}

      {!surah ? <section aria-label="فهرس السور">
        <div className="relative mb-4"><Search className="absolute start-3 top-2.5 size-4 text-muted-foreground" /><Input className="ps-9" aria-label="البحث عن سورة" placeholder="اسم السورة أو رقمها" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <p className="mb-3 text-sm text-muted-foreground">{ar(filtered.length)} سورة</p>
        {!filtered.length ? <p role="status" className="py-8 text-center text-muted-foreground">لا توجد سور مطابقة.</p> : <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((s) => <Button key={s.id} variant="outline" className="h-auto min-h-20 justify-start whitespace-normal px-4 py-3 text-start" aria-label={`فتح سورة ${s.name}`} onClick={() => open({ surah: s.id, ayah: 1 })}>
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary">{ar(s.id)}</span>
          <span><span className="block font-display text-2xl">{s.name}</span><span className="block text-xs text-muted-foreground">{s.revelation === "Meccan" ? "مكية" : "مدنية"} · {ar(s.count)} آية</span></span>
        </Button>)}</div>}
      </section> : <section aria-label={`سورة ${surah.name}`} className="space-y-4">
        <header className="border-y border-gold/50 py-5 text-center">
          <h2 className="font-display text-4xl text-primary">سورة {surah.name}</h2>
          <p className="mt-2 text-xs text-muted-foreground">{surah.revelation === "Meccan" ? "مكية" : "مدنية"} · {ar(surah.count)} آية</p>
          {surah.bismillah && <p className="mt-4 font-quran" lang="ar">{surah.bismillah}</p>}
        </header>
        <SurahRecitation surah={surah.id} name={surah.name} />
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/70 p-3" aria-label="القراءة التلقائية">
          <Button variant={autoScroll ? "secondary" : "outline"} onClick={() => setAutoScroll((active) => !active)} aria-pressed={autoScroll}>
            {autoScroll ? <><Pause />إيقاف مؤقت</> : <><Play />بدء القراءة التلقائية</>}
          </Button>
          <label className="min-w-48 flex-1 space-y-2">
            <span className="block text-xs text-muted-foreground">سرعة التمرير: {ar(scrollSpeed)} بكسل/ثانية</span>
            <Slider dir="rtl" aria-label="سرعة القراءة التلقائية" min={10} max={120} step={5} value={[scrollSpeed]} onValueChange={([value]) => { if (value !== undefined) setScrollSpeed(value); }} />
          </label>
          <span className="text-xs text-muted-foreground">Alt + ↓ تشغيل · Alt + ↑ إيقاف</span>
        </section>
        <div className="flex flex-wrap items-end gap-4 border-b border-border pb-4">
          <label className="min-w-40 flex-1 space-y-3"><span className="block text-xs">حجم خط القرآن: {ar(Math.round(settings.quranFontScale * 100))}٪</span><Slider dir="rtl" aria-label="حجم خط القرآن" min={0.8} max={2} step={0.1} value={[settings.quranFontScale]} onValueChange={([v]) => { if (v !== undefined) update({ quranFontScale: v }); }} /></label>
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(jump); if (Number.isInteger(n) && n >= 1 && n <= surah.count) open({ surah: surah.id, ayah: n }); else toast.error("رقم الآية غير صحيح"); }}>
            <label className="space-y-1 text-xs">الانتقال إلى آية<NumericInput className="w-20" aria-label="رقم الآية" value={jump} onValueChange={setJump} /></label><Button type="submit" variant="outline">انتقال</Button>
          </form>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-xs">من آية<NumericInput className="w-20" aria-label="من آية" value={from} onValueChange={setFrom} /></label>
          <label className="space-y-1 text-xs">إلى آية<NumericInput className="w-20" aria-label="إلى آية" value={to} onValueChange={setTo} /></label>
          <Button variant="outline" onClick={chooseRange}>تحديد النطاق</Button>
        </div>
        {selected.length > 0 && <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 border border-border bg-card p-3 lg:top-2" aria-label="الآيات المحددة">
          <span className="text-sm">{ar(selected.length)} آيات محددة</span>
          <Button variant="outline" onClick={() => copy(selected)}><Copy />نسخ المحدد</Button>
          {canShare && <Button variant="outline" onClick={share}><Share2 />مشاركة</Button>}
          <Button size="icon" variant="ghost" aria-label="إلغاء التحديد" title="إلغاء التحديد" onClick={() => setSelected([])}><X /></Button>
        </div>}
        <div className="divide-y divide-border">{surah.verses.map((v) => {
          const p = { surah: surah.id, ayah: v.id };
          const bookmarked = reading.bookmarks.some((b) => verseKey(b) === verseKey(p));
          return <article key={v.id} id={`verse-${verseKey(p)}`} data-verse={verseKey(p)} className={cn("scroll-mt-40 px-2 py-5 sm:px-4", selected.includes(v.id) ? "bg-accent/40" : position?.ayah === v.id && "bg-secondary/40")}>
            <div className="mb-3 flex items-center gap-3">
              <Checkbox aria-label={`تحديد الآية ${ar(v.id)}`} checked={selected.includes(v.id)} onCheckedChange={(checked) => setSelected((prev) => checked === true ? [...prev, v.id] : prev.filter((id) => id !== v.id))} />
              <Button variant="ghost" size="sm" aria-label={`حفظ موضع القراءة عند الآية ${ar(v.id)}`} onClick={() => open(p)}>الآية {ar(v.id)}</Button>
              <div className="ms-auto flex gap-1">
                <Button variant="ghost" size="icon" aria-label={`نسخ الآية ${ar(v.id)}`} title="نسخ الآية" onClick={() => copy([v.id])}><Copy /></Button>
                <Button variant="ghost" size="icon" aria-label={`${bookmarked ? "إزالة" : "إضافة"} علامة الآية ${ar(v.id)}`} title={bookmarked ? "إزالة من المفضلة" : "حفظ في المفضلة والعلامات"} aria-pressed={bookmarked} onClick={() => mark(p)}><Bookmark className={cn(bookmarked && "fill-gold text-gold")} /></Button>
              </div>
            </div>
            <p className="font-quran break-words text-start" dir="rtl" lang="ar" data-verse-text>{v.text} <span className="whitespace-nowrap text-gold" aria-label={`الآية ${ar(v.id)}`}>﴿{ar(v.id)}﴾</span></p>
          </article>;
        })}</div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <Button variant="outline" disabled={!position || !adjacentVerse(data, position, -1)} onClick={() => { if (position) { const p = adjacentVerse(data, position, -1); if (p) open(p); } }}><ArrowRight />الآية السابقة</Button>
          <span className="text-xs text-muted-foreground">موضع القراءة المحفوظ: {ar(reading.last?.surah === surah.id ? reading.last.ayah : position?.ayah ?? 1)}</span>
          <Button variant="outline" disabled={!position || !adjacentVerse(data, position, 1)} onClick={() => { if (position) { const p = adjacentVerse(data, position, 1); if (p) open(p); } }}>الآية التالية<ArrowLeft /></Button>
        </div>
      </section>}
    </div>
  );
}