import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { recitationsQuery, reciterById, audioUrl } from "@/lib/recitations";
import { useRecitations } from "@/components/RecitationPlayer";

export function SurahRecitation({ surah, name }: { surah: number; name: string }) {
  const player = useRecitations();
  const [id, setId] = useState(player.track?.reciter.id ?? "");
  const { data, isLoading, isError } = useQuery(recitationsQuery);
  const available = (data ?? []).filter((reciter) => reciter.surahs.includes(surah));
  const selectedId = available.some((reciter) => reciter.id === id) ? id : available[0]?.id ?? "";
  const reciter = reciterById(available, selectedId);
  const canPlay = !!reciter && !!audioUrl(reciter, surah);

  if (isLoading) return <p role="status" className="border-b border-border pb-4 text-xs text-muted-foreground">جارٍ تحميل قائمة القراء المتاحين لهذه السورة…</p>;
  if (isError) return <p role="alert" className="border-b border-border pb-4 text-xs text-destructive">تعذّر تحميل قائمة القراء. افتح قسم القراء وأعد المحاولة بعد التحقق من الاتصال.</p>;
  if (!available.length) return <p role="status" className="border-b border-border pb-4 text-xs text-muted-foreground">لا توجد تلاوة مفهرسة لهذه السورة حاليًا.</p>;

  return <div className="space-y-2 border-b border-border pb-4">
    <div className="flex flex-wrap items-center gap-2">
      <Select value={selectedId} onValueChange={setId}>
        <SelectTrigger className="w-full sm:w-64" aria-label="اختيار القارئ والمصحف"><SelectValue placeholder="اختر القارئ والمصحف" /></SelectTrigger>
        <SelectContent>{available.map((r) => <SelectItem key={r.id} value={r.id}>{r.name} — {r.moshafName}</SelectItem>)}</SelectContent>
      </Select>
      <Button variant="outline" disabled={!canPlay} onClick={() => { if (reciter) player.play({ reciter, surah, name }); }}><Play />استماع للسورة</Button>
    </div>
    {reciter && <p className="text-xs text-muted-foreground">{reciter.moshafName}</p>}
  </div>;
}
