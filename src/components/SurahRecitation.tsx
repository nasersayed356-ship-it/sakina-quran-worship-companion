import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RECITERS, audioUrlForRecitation, reciterById, recitationsForReciter } from "@/lib/recitations";
import { useRecitations } from "@/components/RecitationPlayer";

export function SurahRecitation({ surah, name }: { surah: number; name: string }) {
  const player = useRecitations();
  const [id, setId] = useState(player.track?.reciter.id ?? RECITERS[0]?.id ?? "");
  const reciter = reciterById(id);
  const recitation = recitationsForReciter(id)[0];
  const available = recitation && audioUrlForRecitation(recitation, surah);
  return <div className="space-y-2 border-b border-border pb-4">
    <div className="flex flex-wrap items-center gap-2">
      <Select value={id} onValueChange={setId}><SelectTrigger className="w-full sm:w-64" aria-label="قارئ تلاوة السورة"><SelectValue /></SelectTrigger><SelectContent>{RECITERS.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>
      <Button variant="outline" disabled={!available} onClick={() => { if (reciter && recitation && available) player.play({ reciter, recitation, surah, name }); }}><Play />استماع للسورة</Button>
    </div>
    {!available && <p role="status" className="text-xs text-muted-foreground">تلاوة هذه السورة غير متاحة لهذا القارئ.</p>}
  </div>;
}