import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Headphones, Play, Search, BookOpen, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { useRecitations } from "@/components/RecitationPlayer";
import { fetchRecitationsForReciter, recitationsForReciter, recitationLabel, searchReciters, type Reciter, type Recitation } from "@/lib/recitations";
import { searchSurahs, type QuranData } from "@/lib/quran";

export function AudioSourceNote() {
  return <footer className="space-y-2 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
    <p>المصدر: <a className="underline" href="https://docs.mp3quran.net/" target="_blank" rel="noreferrer">فهرس MP3Quran الرسمي</a>. تُعرض الرواية ونمط الأداء والسور بحسب بيانات التسجيل نفسه.</p>
    <p>عند تعذر الاتصال بالفهرس الحي، تُعرض قائمة التوافق السابقة. يلزم اتصال بالإنترنت للاستماع؛ لا تُنزّل الملفات ولا تُحفظ للاستماع دون اتصال.</p>
    <p>الاستماع للسورة كاملة دون مزامنة مع الآيات. استمرار الصوت عند قفل الهاتف يعتمد على المتصفح والنظام.</p>
  </footer>;
}
export function ReciterLibrary() {
  const [query, setQuery] = useState("");
  const list = searchReciters(query);
  return <div className="space-y-6">
    <PageHeader title="القرّاء والتلاوات" icon={Headphones} status="ready" />
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input aria-label="بحث عن قارئ" placeholder="بحث عن قارئ" className="ps-9" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
    {!list.length ? <p role="status" className="py-8 text-center text-muted-foreground">لا يوجد قارئ مطابق للبحث.</p> : <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <Link key={r.id} to="/audio/reciter/$reciterId" params={{ reciterId: r.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold"><Headphones className="size-7 shrink-0 text-primary" /><div><h2 className="font-display text-2xl">{r.name}</h2><p className="mt-1 text-xs text-muted-foreground">{r.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة على الأقل في الفهرس الأساسي</p></div></Link>)}</div>}
    <AudioSourceNote />
  </div>;
}
export function ReciterDetail({ reciter, data }: { reciter: Reciter; data: QuranData }) {
  const [query, setQuery] = useState("");
  const [recordings, setRecordings] = useState<Recitation[]>(() => recitationsForReciter(reciter.id));
  const [selectedId, setSelectedId] = useState(recordings[0]?.id ?? "");
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogLive, setCatalogLive] = useState(false);
  const player = useRecitations();

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    void fetchRecitationsForReciter(reciter).then((items) => {
      if (cancelled) return;
      setRecordings(items);
      setSelectedId((current) => items.some((item) => item.id === current) ? current : items[0]?.id ?? "");
      setCatalogLive(true);
    }).catch(() => {
      if (!cancelled) {
        setRecordings(recitationsForReciter(reciter.id));
        setSelectedId((current) => current || recitationsForReciter(reciter.id)[0]?.id || "");
        setCatalogLive(false);
      }
    }).finally(() => { if (!cancelled) setCatalogLoading(false); });
    return () => { cancelled = true; };
  }, [reciter.id]);

  const selected = useMemo(() => recordings.find((item) => item.id === selectedId) ?? recordings[0], [recordings, selectedId]);
  const surahs = searchSurahs(data.surahs, query).filter((s) => selected?.surahs.includes(s.id));
  return <div className="space-y-6">
    <Button asChild variant="outline"><Link to="/audio"><Headphones />جميع القرّاء</Link></Button>
    <PageHeader title={reciter.name} icon={Headphones} status="ready" />
    <div className="space-y-2 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3"><label htmlFor="recitation-choice" className="text-sm font-medium">اختر التسجيل أو الرواية</label>{catalogLoading && <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground"><LoaderCircle className="size-3 animate-spin" />تحديث الفهرس</span>}</div>
      {recordings.length > 1 ? <Select value={selected?.id ?? ""} onValueChange={setSelectedId}>
        <SelectTrigger id="recitation-choice" aria-label="اختيار التسجيل"><SelectValue placeholder="اختر التسجيل" /></SelectTrigger>
        <SelectContent>{recordings.map((item) => <SelectItem key={item.id} value={item.id}>{recitationLabel(item)} · {item.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة</SelectItem>)}</SelectContent>
      </Select> : <p className="text-sm text-foreground">{selected ? recitationLabel(selected) : "لا يوجد تسجيل متاح"}</p>}
      <p className="text-xs text-muted-foreground">{catalogLive ? "بيانات مباشرة من فهرس MP3Quran v4" : "قائمة توافق احتياطية؛ تعذر تحديث الفهرس الحي"}</p>
      {selected && <p className="text-xs text-muted-foreground">{selected.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة متاحة لهذا التسجيل</p>}
    </div>
    <Input aria-label="بحث عن سورة للقارئ" placeholder="بحث عن سورة" value={query} onChange={(e) => setQuery(e.target.value)} />
    {!surahs.length ? <p role="status" className="py-6 text-center text-muted-foreground">لا توجد سور متاحة مطابقة لهذا التسجيل.</p> : <div className="divide-y divide-border">{surahs.map((s) => <div key={s.id} className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary">{s.id.toLocaleString("ar-EG-u-nu-arab")}</span>
      <div className="min-w-0 flex-1"><h2 className="font-display text-2xl">{s.name}</h2><p className="text-xs text-muted-foreground">{s.count.toLocaleString("ar-EG-u-nu-arab")} آية</p></div>
      <Button asChild variant="ghost" size="icon" title="فتح في المصحف"><Link aria-label={`قراءة سورة ${s.name}`} to="/quran" search={{ surah: s.id, ayah: 1 }}><BookOpen /></Link></Button>
      <Button disabled={!selected} variant={player.track?.recitation.id === selected?.id && player.track.surah === s.id ? "default" : "outline"} size="icon" title={`تشغيل سورة ${s.name}`} aria-label={`تشغيل سورة ${s.name}`} onClick={() => selected && player.play({ reciter, recitation: selected, surah: s.id, name: s.name })}><Play /></Button>
    </div>)}</div>}
    <AudioSourceNote />
  </div>;
}
