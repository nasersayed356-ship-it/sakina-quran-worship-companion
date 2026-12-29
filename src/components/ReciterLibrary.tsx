import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Headphones, Play, Search, BookOpen, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { useRecitations } from "@/components/RecitationPlayer";
import { searchReciters, type Reciter } from "@/lib/recitations";
import { searchSurahs, type QuranData } from "@/lib/quran";

export function AudioSourceNote({ style = "رواية حفص عن عاصم · التلاوة المرتلة" }: { style?: string }) {
  return <footer className="space-y-2 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
    <p>المصدر: <a className="underline" href="https://www.mp3quran.net/ar" target="_blank" rel="noreferrer">المكتبة الصوتية للقرآن الكريم</a> · {style}.</p>
    <p>البث من المصدر مباشرة وفق سياسة الاستخدام المنشورة لدى المصدر؛ وهي ليست ترخيصًا مستقلًا موثقًا لكل تسجيل. لا تُنزّل سكينة الملفات ولا تعيد استضافتها، ويلزم اتصال بالإنترنت. راجع <a className="underline" href="https://www.mp3quran.net/eng/privacy" target="_blank" rel="noreferrer">سياسة الموقع</a>. يلزم اتصال بالإنترنت؛ لا تُنزّل الملفات ولا تُحفظ للاستماع دون اتصال.</p>
    <p>الاستماع للسورة كاملة دون مزامنة مع الآيات. استمرار الصوت عند قفل الهاتف يعتمد على المتصفح والنظام.</p>
  </footer>;
}
export function ReciterLibrary() {
  const [query, setQuery] = useState("");
  const list = searchReciters(query).filter((r) => r.id !== "minshawi-muallim");
  return <div className="space-y-6">
    <PageHeader title="القرّاء والتلاوات" icon={Headphones} status="partial" />
    <section className="space-y-3" aria-labelledby="muallim-heading">
      <div>
        <h2 id="muallim-heading" className="font-display text-2xl">المصحف المعلم</h2>
        <p className="text-sm text-muted-foreground">تلاوات تعليمية تساعد على المتابعة والترديد.</p>
      </div>
      <Link to="/audio/reciter/$reciterId" params={{ reciterId: "minshawi-muallim" }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold">
        <BookOpen className="size-7 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">الشيخ محمد صديق المنشاوي</h3>
          <p className="mt-1 text-xs text-muted-foreground">حفص عن عاصم · فهرس ١١٤ سورة · ترديد تعليمي</p>
        </div>
        <Play className="size-5 shrink-0 text-primary" />
      </Link>
      <div className="flex items-start gap-3 rounded-lg border border-dashed border-border p-4" aria-label="الحصري قيد التحقق">
        <Clock3 className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div>
          <h3 className="font-semibold">الشيخ محمود خليل الحصري</h3>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">يعرض فهرس MP3Quran الرسمي رواية حفص عن عاصم — المصحف المعلم للحصري. لم نثبت بعد رابط الملف المباشر لكل سورة أو اكتمال التشغيل والجودة؛ لذلك لا نفعّل التشغيل قبل اختبارها.</p>
          <a className="mt-2 inline-flex min-h-9 items-center text-xs font-semibold text-primary underline underline-offset-4" href="https://www.mp3quran.net/ar/husr" target="_blank" rel="noopener noreferrer">فتح فهرس الحصري الرسمي ↗</a>
          <span className="mt-1 block text-xs text-muted-foreground">التشغيل داخل سكينة: قيد التحقق التقني والحقوقي</span>
        </div>
      </div>
    </section>
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input aria-label="بحث عن قارئ" placeholder="بحث عن قارئ" className="ps-9" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
    {!list.length ? <p role="status" className="py-8 text-center text-muted-foreground">لا يوجد قارئ مطابق للبحث.</p> : <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <Link key={r.id} to="/audio/reciter/$reciterId" params={{ reciterId: r.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold"><Headphones className="size-7 shrink-0 text-primary" /><div><h2 className="font-display text-2xl">{r.name}</h2><p className="mt-1 text-xs text-muted-foreground">{r.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة · حفص عن عاصم</p></div></Link>)}</div>}
    <AudioSourceNote />
  </div>;
}
export function ReciterDetail({ reciter, data }: { reciter: Reciter; data: QuranData }) {
  const [query, setQuery] = useState("");
  const player = useRecitations();
  const surahs = searchSurahs(data.surahs, query).filter((s) => reciter.surahs.includes(s.id));
  const style = reciter.style ?? "التلاوة المرتلة";
  return <div className="space-y-6">
    <Button asChild variant="outline"><Link to="/audio"><Headphones />جميع القرّاء</Link></Button>
    <PageHeader title={reciter.name} icon={Headphones} status={reciter.id === "minshawi-muallim" ? "partial" : "ready"} />
    <p className="text-sm text-muted-foreground">{style} · {reciter.id === "minshawi-muallim" ? "فهرس ١١٤ سورة" : `${reciter.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة`}</p>
    {reciter.id === "minshawi-muallim" && <p className="rounded-lg bg-secondary/50 p-3 text-sm leading-6 text-muted-foreground">هذا فهرس تعليمي يضم ١١٤ سورة، وليس المصحف المرتل المعتاد. لم نتحقق بعد من إتاحة كل ملف صوتي وجودته؛ قد يتعذر تشغيل بعض السور من المصدر. يُعرض نص القرآن من بيانات المصحف المعتمدة في سكينة دون أي تعديل.</p>}
    <Input aria-label="بحث عن سورة للقارئ" placeholder="بحث عن سورة" value={query} onChange={(e) => setQuery(e.target.value)} />
    {!surahs.length ? <p role="status">لا توجد سور مطابقة.</p> : <div className="divide-y divide-border">{surahs.map((s) => <div key={s.id} className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary">{s.id.toLocaleString("ar-EG-u-nu-arab")}</span>
      <div className="min-w-0 flex-1"><h2 className="font-display text-2xl">{s.name}</h2><p className="text-xs text-muted-foreground">{s.count.toLocaleString("ar-EG-u-nu-arab")} آية</p></div>
      <Button asChild variant="ghost" size="icon" title="فتح في المصحف"><Link aria-label={`قراءة سورة ${s.name}`} to="/quran" search={{ surah: s.id, ayah: 1 }}><BookOpen /></Link></Button>
      <Button variant={player.track?.reciter.id === reciter.id && player.track.surah === s.id ? "default" : "outline"} size="icon" title={`تشغيل سورة ${s.name}`} aria-label={`تشغيل سورة ${s.name}`} onClick={() => player.play({ reciter, surah: s.id, name: s.name })}><Play /></Button>
    </div>)}</div>}
    <AudioSourceNote style={style} />
  </div>;
}
