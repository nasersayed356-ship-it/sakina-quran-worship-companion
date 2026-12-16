import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Bookmark, Copy, Share2, ArrowRight, ArrowLeft, Search, X, WifiOff, Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { useSettings } from "@/hooks/use-settings";
import { adjacentVerse, copyVerseText, formatVerses, searchSurahs, validPosition, type QuranData } from "@/lib/quran";
import { emptyReading, readReading, READING_STORAGE_KEY, saveReading, toggleBookmark, verseKey, type ReadingState, type VersePosition } from "@/lib/quran-storage";
import { cn } from "@/lib/utils";
import { SurahRecitation } from "@/components/SurahRecitation";
import { QuranStudyTools } from "@/components/QuranStudyTools";
import { QuranNotesLibrary } from "@/components/QuranNotesLibrary";

import { NumericInput } from "@/components/NumericInput";

const ar = (n: number) => n.toLocaleString("ar-EG-u-nu-arab");

export function QuranReader({ data, focus = null }: { data: QuranData; focus?: VersePosition | null }) {
  const { settings, update } = useSettings();
  const [query, setQuery] = useState("");
  const [reading, setReading] = useState<ReadingState>(emptyReading);
  const [position, setPosition] = useState<VersePosition | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [hiddenVerseIds, setHiddenVerseIds] = useState<number[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [offline, setOffline] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [jump, setJump] = useState("1");
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("1");
  const readingRef = useRef(reading);
  const initialFocusRef = useRef(focus);
  const focusSurah = focus?.surah;
  const focusAyah = focus?.ayah;

  useEffect(() => {
    let loadResult: ReturnType<typeof readReading> = { state: emptyReading, status: "unavailable" };
    try { loadResult = readReading(window.localStorage); } catch { /* localStorage access itself may throw */ }
    let saved: ReadingState = loadResult.state;
    setStorageError(loadResult.status === "unavailable" || loadResult.status === "corrupt");
    setStorageWarning(loadResult.status === "recovered");
    saved = { last: saved.last && validPosition(data, saved.last) ? saved.last : null, bookmarks: saved.bookmarks.filter((b) => validPosition(data, b)) };
    readingRef.current = saved;
    setReading(saved);
    const initialFocus = initialFocusRef.current;
    const start = initialFocus && validPosition(data, initialFocus) ? initialFocus : saved.last;
    if (start) { setPosition(start); setJump(String(start.ayah)); }
    setReady(true);
    setCanShare(typeof navigator.share === "function");
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    const syncReading = (event: StorageEvent) => {
      if (event.key !== READING_STORAGE_KEY && event.key !== null) return;
      try {
        const result = readReading(window.localStorage);
        const latest = result.state;
        const next = {
          last: latest.last && validPosition(data, latest.last) ? latest.last : null,
          bookmarks: latest.bookmarks.filter((b) => validPosition(data, b)),
        };
        readingRef.current = next;
        setReading(next);
        setStorageError(result.status === "unavailable" || result.status === "corrupt");
        setStorageWarning(result.status === "recovered");
      } catch {
        setStorageError(true);
      }
    };
    window.addEventListener("storage", syncReading);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("storage", syncReading);
    };
  }, [data]);

  useEffect(() => {
    if (!position) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`verse-${verseKey(position)}`)?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [position]);

  const persist = useCallback((next: ReadingState, allowRecovered = false) => {
    let ok = false;
    try { ok = saveReading(window.localStorage, next, allowRecovered); } catch { /* storage unavailable */ }
    setStorageError(!ok);
    if (ok) setStorageWarning(false);
    if (!ok) toast.error("تعذّر الحفظ على الجهاز؛ التغييرات متاحة لهذه الجلسة فقط");
    readingRef.current = next;
    setReading(next);
    return ok;
  }, []);

  useEffect(() => {
    if (!ready || !focusSurah || !focusAyah) return;
    const nextFocus = { surah: focusSurah, ayah: focusAyah };
    if (!validPosition(data, nextFocus)) return;
    setPosition(nextFocus);
    setJump(String(nextFocus.ayah));
    setSelected([]);
    setShowBookmarks(false);
    const current = readingRef.current;
    if (current.last?.surah !== nextFocus.surah || current.last.ayah !== nextFocus.ayah) {
      persist({ ...current, last: nextFocus });
    }
  }, [focusSurah, focusAyah, data, ready, persist]);

  const open = (p: VersePosition) => {
    if (!validPosition(data, p)) return;
    if (p.surah !== position?.surah) { setSelected([]); setHiddenVerseIds([]); setFrom("1"); setTo("1"); }
    setPosition(p); setJump(String(p.ayah));
    persist({ ...readingRef.current, last: p }, true);
  };
  const surah = position ? data.surahs[position.surah - 1] : undefined;
  const surahId = surah?.id;
  const selectedVerses = surah ? surah.verses.filter((verse) => selected.includes(verse.id)) : [];

  // Track the verse crossing a narrow band around the viewport center. This updates
  // the saved reading position without changing React's selected position or
  // calling scrollIntoView, so passive scrolling never causes a scroll jump.
  useEffect(() => {
    if (!ready || !surahId || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.time - a.time);
      const target = visible[0]?.target;
      if (!target) return;
      const match = /^(\d+):(\d+)$/.exec(target.getAttribute("data-verse") ?? "");
      if (!match) return;
      const next = { surah: Number(match[1]), ayah: Number(match[2]) };
      if (next.surah !== surahId || !validPosition(data, next)) return;
      const current = readingRef.current;
      if (current.last?.surah === next.surah && current.last.ayah === next.ayah) return;
      const updated = { ...current, last: next };
      let saved = false;
      try { saved = saveReading(window.localStorage, updated); } catch { /* storage unavailable */ }
      if (!saved) {
        setStorageError(true);
        return;
      }
      setStorageError(false);
      setStorageWarning(false);
      readingRef.current = updated;
      setReading(updated);
    }, { root: null, rootMargin: "-45% 0px -45% 0px", threshold: 0 });

    document.querySelectorAll<HTMLElement>("article[data-verse]").forEach((verse) => observer.observe(verse));
    return () => observer.disconnect();
  }, [data, ready, surahId, persist]);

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
  const mark = (p: VersePosition) => {
    const removing = readingRef.current.bookmarks.some((b) => verseKey(b) === verseKey(p));
    if (persist(toggleBookmark(readingRef.current, p), true)) toast.success(removing ? "أُزيلت العلامة" : "حُفظت العلامة على الجهاز");
  };
  const chooseRange = () => {
    const a = Number(from), b = Number(to);
    if (!surah || !Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > surah.count) {
      toast.error("أدخل نطاق آيات صحيحاً"); return;
    }
    setSelected(Array.from({ length: b - a + 1 }, (_, i) => a + i));
  };
  const bookmarkKeys = useMemo(() => new Set(reading.bookmarks.map(verseKey)), [reading.bookmarks]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const filtered = searchSurahs(data.surahs, query);
  if (!ready) return <p role="status">جارٍ استعادة موضع القراءة…</p>;

  return (
    <div className="space-y-5">
      {offline && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><WifiOff className="size-4" />قد لا يتوفر اتصال بالشبكة؛ النص المحمّل متاح في هذه الصفحة.</p>}
      {storageError && <p role="alert" className="text-sm text-destructive">تعذّر الحفظ الآمن أو قراءة بيانات التخزين؛ حافظنا على البيانات القديمة، وقد لا تُحفظ التغييرات بعد إغلاق الصفحة.</p>}
      {storageWarning && <p role="status" className="text-sm text-muted-foreground">استعدنا البيانات السليمة وتجاوزنا بعض السجلات التالفة؛ عند حفظ موضع القراءة أو تعديل العلامات سنحفظ البيانات السليمة ونتجاوز السجلات غير الصالحة.</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant={!surah && !showBookmarks ? "default" : "outline"} onClick={() => { setPosition(null); setSelected([]); setHiddenVerseIds([]); setShowBookmarks(false); }}><BookOpen />فهرس السور</Button>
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

      {!surah && <QuranNotesLibrary data={data} onOpen={(p) => open(p)} />}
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
        {selected.length > 0 && <QuranStudyTools surah={surah.id} selectedVerses={selectedVerses} hiddenVerseIds={hiddenVerseIds} onHiddenVerseIdsChange={setHiddenVerseIds} />}
        <div className="divide-y divide-border">{surah.verses.map((v) => {
          const p = { surah: surah.id, ayah: v.id };
          const bookmarked = bookmarkKeys.has(verseKey(p));
          return <article key={v.id} id={`verse-${verseKey(p)}`} data-verse={verseKey(p)} className={cn("scroll-mt-40 px-2 py-5 sm:px-4", selectedSet.has(v.id) ? "bg-accent/40" : position?.ayah === v.id && "bg-secondary/40")}>
            <div className="mb-3 flex items-center gap-3">
              <Checkbox aria-label={`تحديد الآية ${ar(v.id)}`} checked={selectedSet.has(v.id)} onCheckedChange={(checked) => setSelected((prev) => checked === true ? [...prev, v.id] : prev.filter((id) => id !== v.id))} />
              <Button variant="ghost" size="sm" aria-label={`حفظ موضع القراءة عند الآية ${ar(v.id)}`} onClick={() => open(p)}>الآية {ar(v.id)}</Button>
              <div className="ms-auto flex gap-1">
                <Button variant="ghost" size="icon" aria-label={`نسخ الآية ${ar(v.id)}`} title="نسخ الآية" onClick={() => copy([v.id])}><Copy /></Button>
                <Button variant="ghost" size="icon" aria-label={`${bookmarked ? "إزالة" : "إضافة"} علامة الآية ${ar(v.id)}`} title={bookmarked ? "إزالة من المفضلة" : "حفظ في المفضلة والعلامات"} aria-pressed={bookmarked} onClick={() => mark(p)}><Bookmark className={cn(bookmarked && "fill-gold text-gold")} /></Button>
              </div>
            </div>
            {hiddenVerseIds.includes(v.id) ? <div className="rounded-md bg-secondary/50 p-4 text-center"><p className="mb-2 text-sm text-muted-foreground">الآية مخفية لاختبار الحفظ</p><Button type="button" variant="outline" size="sm" onClick={() => setHiddenVerseIds((ids) => ids.filter((id) => id !== v.id))}><Eye />إظهار الآية {ar(v.id)}</Button></div> : <p className="font-quran break-words text-start" dir="rtl" lang="ar" data-verse-text>{v.text} <span className="whitespace-nowrap text-gold" aria-label={`الآية ${ar(v.id)}`}>﴿{ar(v.id)}﴾</span></p>}
          </article>;
        })}</div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <Button variant="outline" disabled={!position || !adjacentVerse(data, position, -1)} onClick={() => { if (position) { const p = adjacentVerse(data, position, -1); if (p) open(p); } }}><ArrowRight />الآية السابقة</Button>
          <span className="text-xs text-muted-foreground">موضع القراءة: {ar(position?.ayah ?? 1)}</span>
          <Button variant="outline" disabled={!position || !adjacentVerse(data, position, 1)} onClick={() => { if (position) { const p = adjacentVerse(data, position, 1); if (p) open(p); } }}>الآية التالية<ArrowLeft /></Button>
        </div>
      </section>}
    </div>
  );
}