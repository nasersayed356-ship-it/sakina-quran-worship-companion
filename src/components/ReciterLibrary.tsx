import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Headphones, Play, Search, BookOpen, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { useRecitations } from "@/components/RecitationPlayer";
import { recitationsQuery, searchReciters, type Reciter } from "@/lib/recitations";
import { searchSurahs, type QuranData } from "@/lib/quran";

export function AudioSourceNote() {
  return <footer className="space-y-2 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
    <p>مصدر فهرس القراء والمصاحف وروابط الملفات: <a className="underline" href="https://www.mp3quran.net/ar" target="_blank" rel="noopener noreferrer">MP3Quran</a> · تُعرض الرواية/نوع المصحف كما يرد في بيانات المصدر.</p>
    <p>يتم جلب الفهرس من واجهة MP3Quran الرسمية عند توفر الاتصال، وتُبنى قائمة السور من <code>surah_list</code> لكل مصحف على حدة. عدد السور المعروض هو عدد العناصر الواردة في القائمة، وليس افتراضًا بأن كل قارئ يملك ١١٤ سورة.</p>
    <p>التشغيل من خادم المصدر مباشرة. لا تُنزّل الملفات ولا تُحفظ للاستماع دون اتصال في هذه المكتبة. استمرار الصوت عند قفل الهاتف يعتمد على المتصفح والنظام.</p>
    <p>الاستماع للسورة كاملة دون مزامنة مع الآيات. توقيتات الآيات/الكلمات والمشغل المتزامن غير متاحة في هذا المسار الحالي.</p>
    <p>مرجع الفهرس: <a className="underline" href="https://www.mp3quran.net/api/v3/reciters?language=ar" target="_blank" rel="noopener noreferrer">واجهة القراء والمصاحف</a> · <a className="underline" href="https://www.mp3quran.net/ar/api" target="_blank" rel="noopener noreferrer">توثيق API</a>.</p>
  </footer>;
}

export function ReciterLibrary() {
  const [query, setQuery] = useState("");
  const { data, isLoading, isError, refetch } = useQuery(recitationsQuery);
  const list = searchReciters(data ?? [], query);
  return <div className="space-y-6">
    <PageHeader title="القرّاء والتلاوات" icon={Headphones} status={isError ? "error" : isLoading ? "loading" : "ready"} />
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input aria-label="بحث عن قارئ أو رواية" placeholder="بحث عن قارئ أو رواية" className="ps-9" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
    {isLoading && <p role="status" className="py-8 text-center text-muted-foreground">جارٍ جلب القراء والمصاحف من المصدر…</p>}
    {isError && <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 p-4 text-sm"><p>تعذّر جلب فهرس القراء. تحقق من الاتصال ثم أعد المحاولة؛ لم نستبدل البيانات ببيانات تخمينية.</p><Button variant="outline" onClick={() => { void refetch(); }}><RefreshCw />إعادة المحاولة</Button></div>}
    {!isLoading && !isError && !list.length && <p role="status" className="py-8 text-center text-muted-foreground">{query ? "لا يوجد قارئ أو مصحف مطابق للبحث." : "لا توجد مصاحف متاحة في الفهرس حاليًا."}</p>}
    {!!list.length && <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <Link key={r.id} to="/audio/reciter/$reciterId" params={{ reciterId: r.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold"><Headphones className="size-7 shrink-0 text-primary" /><div className="min-w-0"><h2 className="font-display text-2xl">{r.name}</h2><p className="mt-1 text-xs text-muted-foreground">{r.moshafName}</p><p className="mt-1 text-xs text-muted-foreground">{r.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة متاحة في هذا المصحف</p></div></Link>)}</div>}
    <AudioSourceNote />
  </div>;
}

export function ReciterDetail({ reciter, data }: { reciter: Reciter; data: QuranData }) {
  const [query, setQuery] = useState("");
  const player = useRecitations();
  const surahs = searchSurahs(data.surahs, query).filter((s) => reciter.surahs.includes(s.id));
  return <div className="space-y-6">
    <Button asChild variant="outline"><Link to="/audio"><Headphones />جميع القراء والمصاحف</Link></Button>
    <PageHeader title={reciter.name} icon={Headphones} status="ready" />
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="font-medium">{reciter.moshafName}</p>
      <p className="mt-1 text-xs text-muted-foreground">{reciter.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة متاحة من أصل ١١٤ سورة</p>
      {reciter.surahs.length === 114 && <p className="mt-1 text-xs text-primary">الفهرس يعلن توفر السور الـ114 لهذا المصحف؛ لم نتحقق بعد من تشغيل كل ملف على حدة.</p>}
    </div>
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
