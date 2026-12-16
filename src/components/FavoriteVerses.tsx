import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { emptyReading, loadReading, readReading, READING_STORAGE_KEY, saveReading, toggleBookmark, verseKey, type ReadingState } from "@/lib/quran-storage";
import { validPosition, type QuranData } from "@/lib/quran";

export function FavoriteVerses({ data }: { data: QuranData }) {
  const [reading, setReading] = useState<ReadingState>(emptyReading);
  const [ready, setReady] = useState(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => {
      try {
        const result = readReading(window.localStorage);
        setReading(result.state);
        setStorageNotice(
          result.status === "unavailable" ? "التخزين المحلي غير متاح؛ قد لا تظهر الآيات المحفوظة على هذا الجهاز." :
          result.status === "corrupt" ? "تعذّرت قراءة سجل المفضلة بسبب تلف بياناته؛ لم نحذف السجل الأصلي." :
          result.status === "recovered" ? "بعض بيانات المفضلة غير صالحة؛ عُرضت البيانات السليمة فقط وحُفظ السجل الأصلي دون استبدال." :
          null,
        );
      } catch {
        setStorageNotice("تعذّر الوصول إلى التخزين المحلي في هذا المتصفح.");
      }
    };
    refresh();
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === READING_STORAGE_KEY || event.key === null) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  if (!ready) return <p role="status">جارٍ تحميل الآيات المحفوظة…</p>;
  const bookmarks = reading.bookmarks.filter((p) => validPosition(data, p));
  return <section className="space-y-4" aria-label="الآيات المفضلة">
    {storageNotice && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{storageNotice}</p>}
    {!bookmarks.length ? <p className="py-8 text-center text-muted-foreground">لا توجد آيات محفوظة في المفضلة.</p> : bookmarks.map((p) => {
      const s = data.surahs[p.surah - 1];
      const v = s?.verses[p.ayah - 1];
      if (!s || !v) return null;
      return <article key={verseKey(p)} className="space-y-3 border-b border-border py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button asChild variant="outline"><Link to="/quran" search={{ surah: p.surah, ayah: p.ayah }}><BookOpen />{s.name} · الآية {p.ayah.toLocaleString("ar-EG-u-nu-arab")}</Link></Button>
          <Button variant="ghost" size="icon" title="إزالة من المفضلة" aria-label={`إزالة ${verseKey(p)} من المفضلة`} onClick={() => {
            try {
              const next = toggleBookmark(loadReading(window.localStorage), p);
              // Removing a verse is an explicit user action, so it may normalize
              // recoverable entries while preserving every valid bookmark.
              if (saveReading(window.localStorage, next, true)) {
                setReading(next);
                setStorageNotice(null);
              } else {
                toast.error("تعذّر حفظ التغيير؛ احتفظنا بسجل المفضلة الأصلي دون استبداله");
              }
            } catch {
              toast.error("تعذّر الوصول إلى التخزين المحلي على هذا الجهاز");
            }
          }}><Trash2 /></Button>
        </div>
        <p className="font-quran" lang="ar">{v.text} <span className="text-gold">﴿{p.ayah.toLocaleString("ar-EG-u-nu-arab")}﴾</span></p>
      </article>;
    })}
  </section>;
}