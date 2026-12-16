import { z } from "zod";
import { validPositionByCounts } from "@/lib/quran";
import type { VersePosition } from "@/lib/quran-storage";

export const QURAN_NOTES_STORAGE_KEY = "sakina.quran.notes.v1";
export const quranNotesSchema = z.record(z.string(), z.string().max(5000)).superRefine((notes, context) => {
  const entries = Object.entries(notes);
  if (entries.length > 6236) {
    context.addIssue({ code: "custom", message: "Too many Quran notes" });
  }
  for (const [key, value] of entries) {
    const match = /^(\\d{1,3}):(\\d{1,3})$/.exec(key);
    const position = match ? { surah: Number(match[1]), ayah: Number(match[2]) } : null;
    if (!position || !validPositionByCounts(position) || !value.trim()) {
      context.addIssue({ code: "custom", message: "Invalid Quran note entry", path: [key] });
    }
  }
});
export type QuranNotes = z.infer<typeof quranNotesSchema>;
export type QuranNotesRead = { notes: QuranNotes; status: "missing" | "ok" | "corrupt" | "unavailable" };
const emptyNotes: QuranNotes = {};

export function quranNoteKey(position: VersePosition) {
  return `${position.surah}:${position.ayah}`;
}

export function readQuranNotes(storage: Pick<Storage, "getItem">): QuranNotesRead {
  let raw: string | null;
  try {
    raw = storage.getItem(QURAN_NOTES_STORAGE_KEY);
  } catch {
    return { notes: emptyNotes, status: "unavailable" };
  }
  if (raw === null) return { notes: emptyNotes, status: "missing" };
  try {
    const parsed = quranNotesSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? { notes: parsed.data, status: "ok" }
      : { notes: emptyNotes, status: "corrupt" };
  } catch {
    return { notes: emptyNotes, status: "corrupt" };
  }
}

export function saveQuranNote(
  storage: Pick<Storage, "getItem" | "setItem">,
  position: VersePosition,
  note: string,
): boolean {
  if (!validPositionByCounts(position) || note.length > 5000) return false;
  const current = readQuranNotes(storage);
  if (current.status !== "missing" && current.status !== "ok") return false;
  const next = { ...current.notes };
  const key = quranNoteKey(position);
  const clean = note.trim();
  if (clean) next[key] = clean;
  else delete next[key];
  const parsed = quranNotesSchema.safeParse(next);
  if (!parsed.success) return false;
  try {
    storage.setItem(QURAN_NOTES_STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}
