import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Headphones, Play, Search, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { useRecitations } from "@/components/RecitationPlayer";
import { searchReciters, type Reciter } from "@/lib/recitations";
import { searchSurahs, type QuranData } from "@/lib/quran";

export function AudioSourceNote() {
  return <footer className="space-y-2 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
    <p>المصدر: <a className="underline" href="https://www.mp3quran.net/ar" target="_blank" rel="noreferrer">المكتبة الصوتية للقرآن الكريم</a> · رواية حفص عن عاصم · تلاوات مرتلة.</p>
    <p>البث من المصدر مباشرة بإذن استخدام مواده وروابطه المنشور في <a className="underline" href="https://www.mp3quran.net/eng/privacy" target="_blank" rel="noreferrer">سياسة الموقع</a>. يلزم اتصال بالإنترنت؛ لا تُنزّل الملفات ولا تُحفظ للاستماع دون اتصال.</p>
    <p>الاستماع للسورة كاملة دون مزامنة مع الآيات. استمرار الصوت عند قفل الهاتف يعتمد على المتصفح والنظام.</p>
    <p role="note" className="rounded-md border border-gold/40 bg-secondary/40 p-3">تنبيه دقة الفهرس: قائمة القراء ومسارات الصوت المعروضة هنا نسخة أولية ثابتة وليست مزامنة مباشرة مع فهرس MP3Quran؛ قد تتغير السور المتاحة أو مسارات الملفات والروايات. لا يُعد ظهور ١١٤ سورة في البطاقة إثباتًا لاكتمال المصحف. يجري اعتماد التغطية النهائية فقط بعد جلب بيانات المصاحف وحقول surah_list وserver من واجهة المصدر والتحقق منها.</p>
    <p>مرجع فهرس المصدر: <a className="underline" href="https://www.mp3quran.net/api/v3/reciters?language=ar" target="_blank" rel="noopener noreferrer">واجهة القراء والمصاحف الرسمية</a> · <a className="underline" href="https://www.mp3quran.net/ar/api" target="_blank" rel="noopener noreferrer">توثيق API</a>.</p>
  </footer>;
}
export function ReciterLibrary() {
  const [query, setQuery] = useState("");
  const list = searchReciters(query);
  return <div className="space-y-6">
    <PageHeader title="القرّاء والتلاوات" icon={Headphones} status="ready" />
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input aria-label="بحث عن قارئ" placeholder="بحث عن قارئ" className="ps-9" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
    {!list.length ? <p role="status" className="py-8 text-center text-muted-foreground">لا يوجد قارئ مطابق للبحث.</p> : <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <Link key={r.id} to="/audio/reciter/$reciterId" params={{ reciterId: r.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold"><Headphones className="size-7 shrink-0 text-primary" /><div><h2 className="font-display text-2xl">{r.name}</h2><p className="mt-1 text-xs text-muted-foreground">حفص عن عاصم · تغطية السور قيد التحقق من فهرس المصدر</p></div></Link>)}</div>}
    <AudioSourceNote />
  </div>;
}
export function ReciterDetail({ reciter, data }: { reciter: Reciter; data: QuranData }) {
  const [query, setQuery] = useState("");
  const player = useRecitations();
  const surahs = searchSurahs(data.surahs, query).filter((s) => reciter.surahs.includes(s.id));
  return <div className="space-y-6">
    <Button asChild variant="outline"><Link to="/audio"><Headphones />جميع القرّاء</Link></Button>
    <PageHeader title={reciter.name} icon={Headphones} status="ready" />
    <p className="text-sm text-muted-foreground">حفص عن عاصم · مرتل · تغطية السور قيد التحقق من فهرس المصدر</p>
    <Input aria-label="بحث عن سورة للقارئ" placeholder="بحث عن سورة" value={query} onChange={(e) => setQuery(e.target.value)} />
    {!surahs.length ? <p role="status">لا توجد سور مطابقة.</p> : <div className="divide-y divide-border">{surahs.map((s) => <div key={s.id} className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary">{s.id.toLocaleString("ar-EG-u-nu-arab")}</span>
      <div className="min-w-0 flex-1"><h2 className="font-display text-2xl">{s.name}</h2><p className="text-xs text-muted-foreground">{s.count.toLocaleString("ar-EG-u-nu-arab")} آية</p></div>
      <Button asChild variant="ghost" size="icon" title="فتح في المصحف"><Link aria-label={`قراءة سورة ${s.name}`} to="/quran" search={{ surah: s.id, ayah: 1 }}><BookOpen /></Link></Button>
      <Button variant={player.track?.reciter.id === reciter.id && player.track.surah === s.id ? "default" : "outline"} size="icon" title={`تشغيل سورة ${s.name}`} aria-label={`تشغيل سورة ${s.name}`} onClick={() => player.play({ reciter, surah: s.id, name: s.name })}><Play /></Button>
    </div>)}</div>}
    <AudioSourceNote />
  </div>;
}