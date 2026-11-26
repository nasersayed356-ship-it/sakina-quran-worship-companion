import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RECITERS, audioUrl, reciterById } from "@/lib/recitations";
import { useRecitations } from "@/components/RecitationPlayer";

export function SurahRecitation({ surah, name }: { surah: number; name: string }) {
  const player = useRecitations();
  const [id, setId] = useState(player.track?.reciter.id ?? RECITERS[0]?.id ?? "");
  const reciter = reciterById(id);
  const available = reciter && audioUrl(reciter, surah);
  return <div className="sakina-surface space-y-3 rounded-2xl border border-gold/20 bg-card/65 p-4 shadow-sm backdrop-blur-sm">
    <div className="flex flex-wrap items-center gap-2">
      <Select value={id} onValueChange={setId}><SelectTrigger className="w-full border-gold/25 bg-background/70 sm:w-64" aria-label="قارئ تلاوة السورة"><SelectValue /></SelectTrigger><SelectContent>{RECITERS.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>
      <Button variant="outline" disabled={!available} onClick={() => { if (reciter && available) player.play({ reciter, surah, name }); }}><Play />استماع للسورة</Button>
    </div>
    {!available && <p role="status" className="text-xs text-muted-foreground">هذه السورة غير مدرجة في القائمة المحلية لهذا القارئ؛ والقائمة ليست تحققًا لحظيًا من ملفات المصدر.</p>}
  </div>;
}