import { normalizeSearch } from "@/lib/quran";

// Official Arabic MP3Quran v3 catalog; verified 2026-10-24. See docs/AUDIO_SOURCE.md.
export const RECITERS = [
  { id: "sudais", name: "عبدالرحمن السديس", path: "abdulrahman-sudais/r1" },
  { id: "shuraim", name: "سعود الشريم", path: "saud-shuraim/r1" },
  { id: "maher", name: "ماهر المعيقلي", path: "maher-muaiqly/r1" },
  { id: "afasy", name: "مشاري العفاسي", path: "mishary-alafasy/r1" },
  { id: "abdulbasit", name: "عبدالباسط عبدالصمد", path: "abdulbasit-abdulsamad/r3" },
  { id: "minshawi", name: "محمد صديق المنشاوي", path: "muhammad-minshawi/r1" },
  { id: "husary", name: "محمود خليل الحصري", path: "mahmoud-husary/r1" },
  { id: "mustafa-ismail", name: "مصطفى إسماعيل", path: "mustafa-ismail/r1" },
  { id: "shatri", name: "شيخ أبو بكر الشاطري", path: "abubakr-shatri/r1" },
  { id: "fares", name: "فارس عباد", path: "fares-abbad/r1" },
].map((r) => ({ ...r, surahs: Array.from({ length: 114 }, (_, i) => i + 1) }));
export type Reciter = (typeof RECITERS)[number];
export function reciterById(id: string) { return RECITERS.find((r) => r.id === id); }
export function searchReciters(query: string) { return RECITERS.filter((r) => normalizeSearch(r.name).includes(normalizeSearch(query))); }
export function audioUrl(reciter: Reciter, surah: number): string | null {
  if (!Number.isInteger(surah) || !reciter.surahs.includes(surah)) return null;
  return `https://cdn.mp3quran.net/audio/${reciter.path}/${String(surah).padStart(3, "0")}.mp3`;
}
export function nextAvailableSurah(reciter: Reciter, surah: number, step: -1 | 1) {
  return reciter.surahs[reciter.surahs.indexOf(surah) + step] ?? null;
}
export function audioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  return `${Math.floor(seconds / 60).toLocaleString("ar")}:${Math.floor(seconds % 60).toLocaleString("ar", { minimumIntegerDigits: 2 })}`;
}