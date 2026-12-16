import { latinDigits } from "@/lib/numerals";
import { z } from "zod";
import type { VersePosition } from "./quran-storage";

const surahSchema = z.object({
  id: z.number().int().min(1).max(114),
  name: z.string().min(1),
  transliteration: z.string().min(1),
  revelation: z.enum(["Meccan", "Medinan"]),
  count: z.number().int().min(1).max(286),
  bismillah: z.string().optional(),
  verses: z.array(z.object({ id: z.number().int().positive(), text: z.string().min(1) })),
});
export type Surah = z.infer<typeof surahSchema>;
export type QuranData = { surahs: Surah[] };

// Lightweight canonical verse counts: used by backup validation without loading Quran text.
export const QURAN_VERSE_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110,
  98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88,
  75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24,
  13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3,
  9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
] as const;

export function validPositionByCounts(position: VersePosition): boolean {
  const count = QURAN_VERSE_COUNTS[position.surah - 1];
  return count !== undefined && Number.isInteger(position.ayah) && position.ayah >= 1 && position.ayah <= count;
}

export function validateQuran(raw: unknown): QuranData {
  const data = z.object({ surahs: z.array(surahSchema).length(114) }).parse(raw);
  let total = 0;
  data.surahs.forEach((s, i) => {
    if (s.id !== i + 1 || s.count !== s.verses.length || s.count !== QURAN_VERSE_COUNTS[i]) throw new Error("Invalid surah identifiers or verse counts");
    s.verses.forEach((v, n) => {
      if (v.id !== n + 1) throw new Error("Invalid verse identifiers");
    });
    total += s.count;
  });
  if (total !== 6236) throw new Error("Incomplete Quran dataset");
  return data;
}

// Normalization is ONLY for index searches; displayed/copied Quran text is never normalized.
export function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").trim().toLowerCase();
}

export function searchSurahs(surahs: Surah[], query: string): Surah[] {
  const q = latinDigits(normalizeSearch(query));
  return surahs.filter((s) => normalizeSearch(s.name).includes(q) || s.transliteration.toLowerCase().includes(q) || String(s.id) === q);
}

export function validPosition(data: QuranData, p: VersePosition) {
  if (!Number.isSafeInteger(p.surah) || !Number.isSafeInteger(p.ayah) || p.surah < 1 || p.surah > 114 || p.ayah < 1) return false;
  const s = data.surahs[p.surah - 1];
  return Boolean(s && p.ayah <= s.count);
}

/** Tilawa word indexes are 1-based within the exact approved Uthmani ayah.
 * The Quran text is never normalized or rewritten to calculate this boundary. */
export function validWordPosition(data: QuranData, p: VersePosition & { word: number }): boolean {
  if (!validPosition(data, p) || !Number.isSafeInteger(p.word) || p.word < 1) return false;
  const verse = data.surahs[p.surah - 1]?.verses[p.ayah - 1];
  if (!verse) return false;
  const words = verse.text.trim().split(/\\s+/u).filter(Boolean);
  return p.word <= words.length;
}

export function adjacentVerse(data: QuranData, p: VersePosition, step: -1 | 1): VersePosition | null {
  if (!validPosition(data, p)) return null;
  const s = data.surahs[p.surah - 1];
  if (!s) return null;
  if (p.ayah + step >= 1 && p.ayah + step <= s.count) return { ...p, ayah: p.ayah + step };
  const next = data.surahs[p.surah - 1 + step];
  return next ? { surah: next.id, ayah: step === 1 ? 1 : next.count } : null;
}

export function formatVerses(surah: Surah, ids: number[]): string {
  const selected = surah.verses.filter((v) => ids.includes(v.id));
  if (!selected.length) throw new Error("No verses selected");
  return selected.map((v) => `${v.text} [${surah.name} ${surah.id}:${v.id}]`).join("\n");
}

export async function copyVerseText(text: string, clipboard: Pick<Clipboard, "writeText">) {
  await clipboard.writeText(text);
}