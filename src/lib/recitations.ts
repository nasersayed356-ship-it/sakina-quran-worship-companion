import { normalizeSearch } from "@/lib/quran";

// Existing, reviewed MP3Quran v3 catalogue. New v4 records must be verified and bundled before use.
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
  audioBase?: string;
  audioPattern?: string;
  riwayah?: string;
  style?: RecitationStyle;
};

// Bundled v3 entries preserve playback without a runtime catalogue request.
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
    audio?: { base?: unknown; files?: { original?: unknown } };
  }>;
};

const styles = new Set<RecitationStyle>(["murattal", "mujawwad", "muallim", "archival", "featured"]);

export function parseMp3QuranV4Recitations(payload: unknown, reciter: Reciter): Recitation[] {
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as V4RecitationPayload).data)) return [];
  const rows = (payload as V4RecitationPayload).data ?? [];
  const reciterCode = reciter.path.split("/")[0];
  const codePattern = new RegExp(`^${reciterCode}/r[1-9][0-9]*import { normalizeSearch } from "@/lib/quran";

// Existing, reviewed MP3Quran v3 catalogue. New v4 records must be verified and bundled before use.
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
  audioBase?: string;
  audioPattern?: string;
  riwayah?: string;
  style?: RecitationStyle;
};

// Bundled v3 entries preserve playback without a runtime catalogue request.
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
    audio?: { base?: unknown; files?: { original?: unknown } };
  }>;
};

const styles = new Set<RecitationStyle>(["murattal", "mujawwad", "muallim", "archival", "featured"]);

export function parseMp3QuranV4Recitations(payload: unknown, reciter: Reciter): Recitation[] {
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as V4RecitationPayload).data)) return [];
  const rows = (payload as V4RecitationPayload).data ?? [];
);
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object" || typeof row.code !== "string" || !codePattern.test(row.code)) return [];
    const surahs = Array.isArray(row.coverage?.surahs)
      ? row.coverage.surahs.filter((n): n is number => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 114)
      : [];
    if (!surahs.length) return [];
    const riwayah = Array.isArray(row.riwayahs)
      ? row.riwayahs.find((item) => item && typeof item.code === "string")?.code
      : undefined;
    const style = typeof row.style === "string" && styles.has(row.style as RecitationStyle)
      ? row.style as RecitationStyle
      : undefined;
    const audioBase = typeof row.audio?.base === "string" ? row.audio.base : undefined;
    const audioPattern = typeof row.audio?.files?.original === "string" ? row.audio.files.original : undefined;
    const safeAudio = (() => {
      if (!audioBase || !audioPattern || !audioPattern.includes("{surah:03d}")) return {};
      try {
        const base = new URL(audioBase);
        if (base.protocol !== "https:" || base.hostname !== "cdn.mp3quran.net" || base.pathname !== `/audio/${row.code}/` || base.search || base.hash) return {};
        if (!/^[A-Za-z0-9._{}:-]+$/.test(audioPattern) || audioPattern.includes("..") || (audioPattern.match(/\{surah:03d\}/g) ?? []).length !== 1) return {};
        return { audioBase: base.toString(), audioPattern };
      } catch { return {}; }
    })();
    return [{
      id: row.code,
      reciterId: reciter.id,
      sourcePath: row.code,
      surahs: [...new Set(surahs)].sort((a, b) => a - b),
      sourceCatalog: "mp3quran-v4" as const,
      ...safeAudio,
      ...(typeof riwayah === "string" ? { riwayah } : {}),
      ...(style ? { style } : {}),
    }];
  });
}


export function reciterById(id: string) { return RECITERS.find((r) => r.id === id); }
export function recitationById(id: string) { return RECITATIONS.find((r) => r.id === id); }
export function recitationsForReciter(reciterId: string) { return RECITATIONS.filter((r) => r.reciterId === reciterId); }
export function searchReciters(query: string) { return RECITERS.filter((r) => normalizeSearch(r.name).includes(normalizeSearch(query))); }
export function audioUrlForRecitation(recitation: Recitation, surah: number): string | null {
  if (!Number.isInteger(surah) || !recitation.surahs.includes(surah)) return null;
  if (recitation.sourceCatalog === "mp3quran-v3") {
    return `https://cdn.mp3quran.net/audio/${recitation.sourcePath}/${String(surah).padStart(3, "0")}.mp3`;
  }
  if (!recitation.audioBase || !recitation.audioPattern) return null;
  try {
    const base = new URL(recitation.audioBase);
    if (base.protocol !== "https:" || base.hostname !== "cdn.mp3quran.net" || base.pathname !== `/audio/${recitation.sourcePath}/` || base.search || base.hash) return null;
    if (!/^[A-Za-z0-9._{}:-]+$/.test(recitation.audioPattern) || recitation.audioPattern.includes("..") || (recitation.audioPattern.match(/\{surah:03d\}/g) ?? []).length !== 1) return null;
    const filename = recitation.audioPattern.replace("{surah:03d}", String(surah).padStart(3, "0"));
    const resolved = new URL(filename, base);
    if (resolved.origin !== base.origin || !resolved.pathname.startsWith(base.pathname)) return null;
    return resolved.toString();
  } catch { return null; }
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
