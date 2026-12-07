import { z } from "zod";
import type { VersePosition } from "@/lib/quran-storage";

export const QURAN_NOTES_STORAGE_KEY = "sakina.quran.notes.v1";
const notesSchema = z.record(z.string(), z.string().max(5000));
export type QuranNotes = Record<string, string>;

export function quranNoteKey(position: VersePosition) {
  return `${position.surah}:${position.ayah}`;
}

export function loadQuranNotes(storage: Pick<Storage, "getItem">): QuranNotes {
  try {
    const raw = storage.getItem(QURAN_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    const result = notesSchema.safeParse(parsed);
    return result.success ? result.data : {};
  } catch {
    return {};
  }
}

export function saveQuranNote(
  storage: Pick<Storage, "getItem" | "setItem">,
  position: VersePosition,
  note: string,
): boolean {
  try {
    const notes = loadQuranNotes(storage);
    const key = quranNoteKey(position);
    const clean = note.trim();
    if (clean) notes[key] = clean;
    else delete notes[key];
    storage.setItem(QURAN_NOTES_STORAGE_KEY, JSON.stringify(notesSchema.parse(notes)));
    return true;
  } catch {
    return false;
  }
}
