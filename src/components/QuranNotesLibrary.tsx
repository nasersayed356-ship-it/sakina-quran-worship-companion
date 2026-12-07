import { useEffect, useState } from "react";
import { BookOpen, NotebookPen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { loadQuranNotes, quranNoteKey, saveQuranNote } from "@/lib/quran-study";
import { validPosition, type QuranData } from "@/lib/quran";
import type { VersePosition } from "@/lib/quran-storage";

export function QuranNotesLibrary({ data, onOpen }: { data: QuranData; onOpen: (position: VersePosition) => void }) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);

  const refresh = () => {
    try {
      setNotes(loadQuranNotes(window.localStorage));
    } catch {
      setNotes({});
      toast.error("تعذّر قراءة الملاحظات المحفوظة");
    }
    setReady(true);
  };

  useEffect(() => { refresh(); }, []);

  const entries = Object.entries(notes).flatMap(([key, note]) => {
    const match = /^(\d+):(\d+)$/.exec(key);
    if (!match) return [];
    const position = { surah: Number(match[1]), ayah: Number(match[2]) };
    if (!validPosition(data, position) || !note.trim()) return [];
    return [{ key, note, position, surahName: data.surahs[position.surah - 1]?.name ?? "" }];
  }).sort((a, b) => a.position.surah - b.position.surah || a.position.ayah - b.position.ayah);

  const remove = (position: VersePosition) => {
    try {
      if (!saveQuranNote(window.localStorage, position, "")) {
        toast.error("تعذّر حذف الملاحظة من الجهاز");
        return;
      }
      setNotes((current) => {
        const next = { ...current };
        delete next[quranNoteKey(position)];
        return next;
      });
      toast.success("تم حذف الملاحظة");
    } catch {
      toast.error("التخزين المحلي غير متاح");
    }
  };

  return (
    <section className="space-y-3 border-y border-border py-4" aria-label="ملاحظاتي على الآيات">
      <h2 className="flex items-center gap-2 font-semibold"><NotebookPen className="size-4 text-primary" />ملاحظاتي على الآيات</h2>
      {!ready ? <p role="status" className="text-sm text-muted-foreground">جارٍ تحميل الملاحظات…</p> : !entries.length ? (
        <p className="text-sm text-muted-foreground">لا توجد ملاحظات محفوظة بعد. افتح آية وحددها لإضافة خاطرة أو فائدة.</p>
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.key} className="rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button type="button" variant="link" className="h-auto px-0" onClick={() => onOpen(entry.position)}>
                  <BookOpen />{entry.surahName} · الآية {entry.position.ayah.toLocaleString("ar-EG-u-nu-arab")}
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`حذف ملاحظة ${entry.surahName} الآية ${entry.position.ayah}`} title="حذف الملاحظة" onClick={() => remove(entry.position)}><Trash2 /></Button>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{entry.note}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">تُحفظ هذه الملاحظات على هذا الجهاز والمتصفح فقط، ولا تتم مزامنتها بين الأجهزة.</p>
    </section>
  );
}
