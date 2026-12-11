import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Headphones, Play, Search, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { useRecitations } from "@/components/RecitationPlayer";
import { audioUrlForRecitation, recitationsForReciter, recitationLabel, searchReciters, type Reciter } from "@/lib/recitations";
import { searchSurahs, type QuranData } from "@/lib/quran";

export function AudioSourceNote() {
  return <footer className="space-y-2 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
    <p>المصدر: <a className="underline" href="https://docs.mp3quran.net/" target="_blank" rel="noreferrer">توثيق مكتبة MP3Quran</a>. تُعرض بيانات التسجيلات المدرجة داخل التطبيق فقط.</p>
    <p>يُحدّث فهرس التسجيلات بعد مراجعة بيانات المصدر وإدراجها ضمن إصدار التطبيق؛ لا يعتمد عرض المكتبة على طلب خارجي عند فتح الصفحة. يلزم اتصال بالإنترنت للاستماع إلى الملفات غير المحفوظة محليًا.</p>
    <p>الاستماع للسورة كاملة دون مزامنة مع الآيات. استمرار الصوت عند قفل الهاتف يعتمد على المتصفح والنظام.</p>
  </footer>;
}
export function ReciterLibrary() {
  const [query, setQuery] = useState("");
  const list = searchReciters(query);
  return <div className="space-y-6">
    <PageHeader title="القرّاء والتلاوات" icon={Headphones} status="ready" />
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input aria-label="بحث عن قارئ" placeholder="بحث عن قارئ" className="ps-9" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
    {!list.length ? <p role="status" className="py-8 text-center text-muted-foreground">لا يوجد قارئ مطابق للبحث.</p> : <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <Link key={r.id} to="/audio/reciter/$reciterId" params={{ reciterId: r.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold"><Headphones className="size-7 shrink-0 text-primary" /><div><h2 className="font-display text-2xl">{r.name}</h2><p className="mt-1 text-xs text-muted-foreground">{r.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة في الفهرس الأساسي</p></div></Link>)}</div>}
    <AudioSourceNote />
  </div>;
}
export function ReciterDetail({ reciter, data }: { reciter: Reciter; data: QuranData }) {
  const [query, setQuery] = useState("");
  const recordings = useMemo(() => recitationsForReciter(reciter.id), [reciter.id]);
  const [selectedId, setSelectedId] = useState(recordings[0]?.id ?? "");
  useEffect(() => setSelectedId(recordings[0]?.id ?? ""), [reciter.id, recordings]);
  const selected = recordings.find((item) => item.id === selectedId) ?? recordings[0];
  const surahs = searchSurahs(data.surahs, query).filter((s) => selected?.surahs.includes(s.id));
  const player = useRecitations();
  return <div className="space-y-6">
    <Button asChild variant="outline"><Link to="/audio"><Headphones />جميع القرّاء</Link></Button>
    <PageHeader title={reciter.name} icon={Headphones} status="ready" />
    <div className="space-y-2 rounded-lg border border-border bg-card p-4">
      <label htmlFor="recitation-choice" className="text-sm font-medium">اختر التسجيل أو الرواية</label>
      {recordings.length > 1 ? <Select value={selected?.id ?? ""} onValueChange={setSelectedId}>
        <SelectTrigger id="recitation-choice" aria-label="اختيار التسجيل"><SelectValue placeholder="اختر التسجيل" /></SelectTrigger>
        <SelectContent>{recordings.map((item) => <SelectItem key={item.id} value={item.id}>{recitationLabel(item)} · {item.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة</SelectItem>)}</SelectContent>
      </Select> : <p className="text-sm text-foreground">{selected ? recitationLabel(selected) : "لا يوجد تسجيل موثق لهذا القارئ في الفهرس الحالي."}</p>}
      <p className="text-xs text-muted-foreground">بيانات الفهرس المضمّنة في هذا الإصدار من سكينة</p>
      {selected && <p className="text-xs text-muted-foreground">{selected.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة متاحة لهذا التسجيل</p>}
    </div>
    <Input aria-label="بحث عن سورة للقارئ" placeholder="بحث عن سورة" value={query} onChange={(e) => setQuery(e.target.value)} />
    {!surahs.length ? <p role="status" className="py-6 text-center text-muted-foreground">لا توجد سور متاحة مطابقة لهذا التسجيل.</p> : <div className="divide-y divide-border">{surahs.map((s) => <div key={s.id} className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary">{s.id.toLocaleString("ar-EG-u-nu-arab")}</span>
      <div className="min-w-0 flex-1"><h2 className="font-display text-2xl">{s.name}</h2><p className="text-xs text-muted-foreground">{s.count.toLocaleString("ar-EG-u-nu-arab")} آية</p></div>
      <Button asChild variant="ghost" size="icon" title="فتح في المصحف"><Link aria-label={`قراءة سورة ${s.name}`} to="/quran" search={{ surah: s.id, ayah: 1 }}><BookOpen /></Link></Button>
      <Button disabled={!selected || !audioUrlForRecitation(selected, s.id)} variant={player.track?.recitation.id === selected?.id && player.track?.surah === s.id ? "default" : "outline"} size="icon" title={selected && audioUrlForRecitation(selected, s.id) ? `تشغيل سورة ${s.name}` : "ملف الصوت غير متاح في هذا الإصدار"} aria-label={`تشغيل سورة ${s.name}`} onClick={() => selected && player.play({ reciter, recitation: selected, surah: s.id, name: s.name })}><Play /></Button>
    </div>)}</div>}
    <AudioSourceNote />
  </div>;
}
