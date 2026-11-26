import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { emptyReading, loadReading, saveReading, toggleBookmark, verseKey, type ReadingState } from "@/lib/quran-storage";
import { validPosition, type QuranData } from "@/lib/quran";

export function FavoriteVerses({ data }: { data: QuranData }) {
  const [reading, setReading] = useState<ReadingState>(emptyReading);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReading(loadReading(window.localStorage)); setReady(true); }, []);
  if (!ready) return <p role="status">جارٍ تحميل الآيات المحفوظة…</p>;
  const bookmarks = reading.bookmarks.filter((p) => validPosition(data, p));
  return <section className="space-y-4" aria-label="الآيات المفضلة">
    {!bookmarks.length ? <div className="sakina-surface rounded-2xl border border-gold/20 bg-card/65 px-5 py-10 text-center text-muted-foreground shadow-sm"><BookOpen className="mx-auto mb-3 size-8 text-gold" /><p>لا توجد آيات محفوظة في المفضلة.</p><p className="mt-1 text-sm">يمكنك حفظ أي آية أثناء القراءة لتصل إليها هنا.</p></div> : bookmarks.map((p) => {
      const s = data.surahs[p.surah - 1];
      const v = s?.verses[p.ayah - 1];
      if (!s || !v) return null;
      return <article key={verseKey(p)} className="sakina-surface space-y-3 rounded-2xl border border-gold/20 bg-card/70 p-4 shadow-sm shadow-emerald/5 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button asChild variant="outline"><Link to="/quran" search={{ surah: p.surah, ayah: p.ayah }}><BookOpen />{s.name} · الآية {p.ayah.toLocaleString("ar-EG-u-nu-arab")}</Link></Button>
          <Button variant="ghost" size="icon" title="إزالة من المفضلة" aria-label={`إزالة ${verseKey(p)} من المفضلة`} onClick={async () => {
            const next = toggleBookmark(loadReading(window.localStorage), p);
            if (await saveReading(window.localStorage, next)) setReading(next);
            else toast.error("تعذّر حفظ التغيير على الجهاز");
          }}><Trash2 /></Button>
        </div>
        <p className="font-quran" lang="ar">{v.text} <span className="text-gold">﴿{p.ayah.toLocaleString("ar-EG-u-nu-arab")}﴾</span></p>
      </article>;
    })}
  </section>;
}