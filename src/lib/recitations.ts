import { normalizeSearch } from "@/lib/quran";

// Existing, reviewed MP3Quran v3 catalogue. Dynamic v4 records are preferred when reachable.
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
  { id: "tablawi", name: "محمد محمود الطبلاوي", path: "muhammad-tablawi/r1" },
  { id: "banna", name: "محمود علي البنا", path: "mahmoud-banna/r1" },
  { id: "naina", name: "أحمد نعينع", path: "ahmad-naina/r1" },
  { id: "ajmi", name: "أحمد بن علي العجمي", path: "ahmad-ajmi/r1" },
  { id: "saad-ghamdi", name: "سعد الغامدي", path: "saad-ghamdi/r1" },
  { id: "qatami", name: "ناصر القطامي", path: "nasser-qatami/r1" },
  { id: "yasser-dosari", name: "ياسر الدوسري", path: "yasser-dosari/r1" },
  { id: "hazza", name: "هزاع البلوشي", path: "hazza-balushi/r1", list: "1,6,8,12,13,14,15,17,18,19,20,21,22,25,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,49,50,51,52,53,54,55,56,57,61,63,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114" },
].map(({ list, ...r }: { id: string; name: string; path: string; list?: string }) => ({ ...r, surahs: list ? list.split(",").map(Number) : Array.from({ length: 114 }, (_, i) => i + 1) }));

export type Reciter = (typeof RECITERS)[number];
export type RecitationStyle = "murattal" | "mujawwad" | "muallim" | "archival" | "featured";
export type Recitation = {
  id: string;
  reciterId: Reciter["id"];
  sourcePath: string;
  surahs: number[];
  sourceCatalog: "mp3quran-v3" | "mp3quran-v4";
  riwayah?: string;
  style?: RecitationStyle;
};

// Static entries preserve playback if the live catalogue is unavailable.
export const RECITATIONS: Recitation[] = RECITERS.map((reciter) => ({
  id: `${reciter.id}-catalog-entry`,
  reciterId: reciter.id,
  sourcePath: reciter.path,
  surahs: reciter.surahs,
  sourceCatalog: "mp3quran-v3",
}));

type V4RecitationPayload = {
  data?: Array<{
    code?: unknown;
    style?: unknown;
    riwayahs?: Array<{ code?: unknown }>;
    coverage?: { surahs?: unknown };
  }>;
};

const styles = new Set<RecitationStyle>(["murattal", "mujawwad", "muallim", "archival", "featured"]);

export function parseMp3QuranV4Recitations(payload: unknown, reciter: Reciter): Recitation[] {
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as V4RecitationPayload).data)) return [];
  const rows = (payload as V4RecitationPayload).data ?? [];
  return rows.flatMap((row) => {
    if (typeof row.code !== "string" || !row.code.startsWith(`${reciter.path.split("/")[0]}/`)) return [];
    const surahs = Array.isArray(row.coverage?.surahs)
      ? row.coverage.surahs.filter((n): n is number => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 114)
      : [];
    if (!surahs.length) return [];
    const riwayah = row.riwayahs?.find((item) => typeof item.code === "string")?.code;
    const style = typeof row.style === "string" && styles.has(row.style as RecitationStyle)
      ? row.style as RecitationStyle
      : undefined;
    return [{
      id: row.code,
      reciterId: reciter.id,
      sourcePath: row.code,
      surahs: [...new Set(surahs)].sort((a, b) => a - b),
      sourceCatalog: "mp3quran-v4" as const,
      ...(typeof riwayah === "string" ? { riwayah } : {}),
      ...(style ? { style } : {}),
    }];
  });
}

export async function fetchRecitationsForReciter(reciter: Reciter): Promise<Recitation[]> {
  const reciterCode = reciter.path.split("/")[0];
  const response = await fetch(`https://api.mp3quran.net/v4/recitations?reciter=${encodeURIComponent(reciterCode)}&all=true`, {
    headers: { Accept: "application/json", "Accept-Language": "ar" },
    credentials: "omit",
  });
  if (!response.ok) throw new Error(`تعذر تحميل فهرس التلاوات (${response.status})`);
  const parsed = parseMp3QuranV4Recitations(await response.json(), reciter);
  if (!parsed.length) throw new Error("لا توجد تسجيلات مطابقة في الفهرس الحي");
  return parsed;
}

export async function resolveAudioUrl(recitation: Recitation, surah: number): Promise<string | null> {
  if (!Number.isInteger(surah) || !recitation.surahs.includes(surah)) return null;
  if (recitation.sourceCatalog === "mp3quran-v3") {
    return `https://cdn.mp3quran.net/audio/${recitation.sourcePath}/${String(surah).padStart(3, "0")}.mp3`;
  }
  const response = await fetch(`https://api.mp3quran.net/v4/recitations/${recitation.sourcePath}/surahs/${surah}`, {
    headers: { Accept: "application/json", "Accept-Language": "ar" },
    credentials: "omit",
  });
  if (!response.ok) throw new Error(`الملف غير متاح لهذه السورة (${response.status})`);
  const payload = await response.json() as { data?: { files?: { original?: { url?: unknown } } } };
  const url = payload.data?.files?.original?.url;
  if (typeof url !== "string") throw new Error("لم يرجع المصدر رابط الملف الصوتي");
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "cdn.mp3quran.net") throw new Error("رابط صوتي غير موثوق");
  return parsed.toString();
}

export function reciterById(id: string) { return RECITERS.find((r) => r.id === id); }
export function recitationById(id: string) { return RECITATIONS.find((r) => r.id === id); }
export function recitationsForReciter(reciterId: string) { return RECITATIONS.filter((r) => r.reciterId === reciterId); }
export function searchReciters(query: string) { return RECITERS.filter((r) => normalizeSearch(r.name).includes(normalizeSearch(query))); }
export function audioUrlForRecitation(recitation: Recitation, surah: number): string | null {
  if (recitation.sourceCatalog !== "mp3quran-v3" || !Number.isInteger(surah) || !recitation.surahs.includes(surah)) return null;
  return `https://cdn.mp3quran.net/audio/${recitation.sourcePath}/${String(surah).padStart(3, "0")}.mp3`;
}
export function audioUrl(reciter: Reciter, surah: number): string | null {
  const recitation = RECITATIONS.find((item) => item.reciterId === reciter.id);
  return recitation ? audioUrlForRecitation(recitation, surah) : null;
}
export function nextAvailableSurah(reciter: Reciter, surah: number, step: -1 | 1) {
  return reciter.surahs[reciter.surahs.indexOf(surah) + step] ?? null;
}
export function nextAvailableRecitationSurah(recitation: Recitation, surah: number, step: -1 | 1) {
  return recitation.surahs[recitation.surahs.indexOf(surah) + step] ?? null;
}
export function recitationLabel(recitation: Recitation): string {
  const styleNames: Record<RecitationStyle, string> = {
    murattal: "مرتل", mujawwad: "مجود", muallim: "مصحف معلم", archival: "تسجيل أرشيفي", featured: "مختار",
  };
  const riwayahNames: Record<string, string> = {
    hafs_an_asim: "حفص عن عاصم", warsh_an_nafi: "ورش عن نافع", qalun_an_nafi: "قالون عن نافع",
  };
  return [recitation.riwayah ? riwayahNames[recitation.riwayah] ?? recitation.riwayah : "", recitation.style ? styleNames[recitation.style] : ""].filter(Boolean).join(" · ") || "تسجيل موثّق في الفهرس";
}
export function audioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  return `${Math.floor(seconds / 60).toLocaleString("ar-EG-u-nu-arab")}:${Math.floor(seconds % 60).toLocaleString("ar-EG-u-nu-arab", { minimumIntegerDigits: 2 })}`;
}
