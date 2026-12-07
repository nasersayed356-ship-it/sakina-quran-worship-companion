import { useEffect, useState } from "react";
import { Eye, EyeOff, NotebookPen, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { loadQuranNotes, quranNoteKey, saveQuranNote } from "@/lib/quran-study";
import type { VersePosition } from "@/lib/quran-storage";

type StudyVerse = { id: number; text: string };

export function QuranStudyTools({
  surah,
  selectedVerses,
  hiddenVerseIds,
  onHiddenVerseIdsChange,
}: {
  surah: number;
  selectedVerses: StudyVerse[];
  hiddenVerseIds: number[];
  onHiddenVerseIdsChange: (ids: number[]) => void;
}) {
  const [note, setNote] = useState("");
  const [noteReady, setNoteReady] = useState(false);
  const selected = selectedVerses[0];
  const notePosition: VersePosition | null = selected ? { surah, ayah: selected.id } : null;

  useEffect(() => {
    setNoteReady(false);
    if (!notePosition) {
      setNote("");
      setNoteReady(true);
      return;
    }
    try {
      setNote(loadQuranNotes(window.localStorage)[quranNoteKey(notePosition)] ?? "");
    } catch {
      setNote("");
    }
    setNoteReady(true);
  }, [surah, selected?.id]);

  if (!selectedVerses.length) return null;
  const selectedIds = selectedVerses.map((verse) => verse.id);
  const allHidden = selectedIds.every((id) => hiddenVerseIds.includes(id));
  const anyHidden = selectedIds.some((id) => hiddenVerseIds.includes(id));

  const toggleHidden = () => {
    const next = allHidden
      ? hiddenVerseIds.filter((id) => !selectedIds.includes(id))
      : [...new Set([...hiddenVerseIds, ...selectedIds])];
    onHiddenVerseIdsChange(next);
  };

  const saveNote = () => {
    if (!notePosition) return;
    try {
      if (saveQuranNote(window.localStorage, notePosition, note)) toast.success("تم حفظ الملاحظة على هذا الجهاز");
      else toast.error("تعذّر حفظ الملاحظة؛ تحقق من مساحة التخزين");
    } catch {
      toast.error("التخزين المحلي غير متاح في هذا المتصفح");
    }
  };

  return (
    <section className="space-y-4 rounded-xl border border-gold/40 bg-card p-4" aria-label="أدوات الحفظ والتدبر">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-semibold"><EyeOff className="size-4 text-primary" />اختبار الحفظ</h3>
          <p className="mt-1 text-xs text-muted-foreground">النطاق المحدد: {selectedVerses.length.toLocaleString("ar-EG-u-nu-arab")} آية</p>
        </div>
        <Button type="button" variant="outline" onClick={toggleHidden}>
          {allHidden ? <><Eye />إظهار الآيات المحددة</> : <><EyeOff />إخفاء الآيات المحددة</>}
        </Button>
      </div>
      {anyHidden && <p role="status" className="text-sm text-muted-foreground">الآيات المخفية لا يظهر نصها في المصحف حتى تضغط «إظهار» بجانب كل آية أو تعرض النطاق المحدد.</p>}
      <div className="border-t border-border pt-3">
        <h3 className="flex items-center gap-2 font-semibold"><NotebookPen className="size-4 text-primary" />ملاحظات وتدبر</h3>
        <p className="mt-1 text-xs text-muted-foreground">الملاحظة مرتبطة بالآية {selected.id.toLocaleString("ar-EG-u-nu-arab")} من السورة الحالية، وتحفظ على هذا الجهاز فقط.</p>
        <Textarea
          className="mt-3 min-h-24"
          aria-label="ملاحظة الآية المحددة"
          maxLength={5000}
          placeholder="اكتب فائدة أو سؤالًا أو خاطرة تدبرية…"
          value={note}
          disabled={!noteReady}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{note.length.toLocaleString("ar-EG-u-nu-arab")} / ٥٠٠٠</span>
          <Button type="button" onClick={saveNote} disabled={!noteReady}><Save />حفظ الملاحظة</Button>
        </div>
      </div>
    </section>
  );
}
