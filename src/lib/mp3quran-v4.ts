/**
 * Isolated, read-only MP3Quran v4 metadata adapter.
 *
 * This module does not change the current v3 playback path and does not
 * download media. It accepts only documented stable recitation codes and
 * validates CDN file metadata before any future download workflow can use it.
 */

export type V4AudioVariant = "original" | "mp3_64" | "opus_48";
export type V4RecitationStyle = "murattal" | "mujawwad" | "muallim" | "featured" | "archival";

export type V4Recitation = {
  code: string;
  riwayahs: string[];
  style: V4RecitationStyle | null;
  complete: boolean | null;
  surahs: number[];
};

export type V4AudioFile = {
  variant: V4AudioVariant;
  url: string;
  bytes: number | null;
  sha256: string | null;
  bitrateKbps: number | null;
};

const CDN_HOST = "cdn.mp3quran.net";
const STYLES = new Set<V4RecitationStyle>(["murattal", "mujawwad", "muallim", "featured", "archival"]);
const VARIANTS = ["original", "mp3_64", "opus_48"] as const;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validSurahs(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 114))]
    .sort((a, b) => a - b);
}

function validCode(value: unknown): value is string {
  return typeof value === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*\/r[1-9][0-9]*$/.test(value);
}

/** Parse one page of GET /v4/recitations. Pagination is deliberately caller-owned. */
export function parseV4Recitations(payload: unknown): V4Recitation[] {
  if (!record(payload) || !Array.isArray(payload.data)) {
    throw new Error("صيغة فهرس التلاوات v4 غير متوقعة.");
  }

  const seenCodes = new Set<string>();
  const result: V4Recitation[] = [];
  for (const item of payload.data) {
    if (!record(item) || !validCode(item.code) || seenCodes.has(item.code)) continue;
    if (!record(item.coverage) || !Array.isArray(item.riwayahs)) continue;

    const surahs = validSurahs(item.coverage.surahs);
    const riwayahs = [...new Set(item.riwayahs
      .filter(record)
      .map((riwayah) => riwayah.code)
      .filter((code): code is string => typeof code === "string" && /^[a-z0-9_]+$/.test(code)))];

    seenCodes.add(item.code);
    result.push({
      code: item.code,
      riwayahs,
      style: typeof item.style === "string" && STYLES.has(item.style as V4RecitationStyle)
        ? item.style as V4RecitationStyle
        : null,
      complete: typeof item.coverage.complete === "boolean" ? item.coverage.complete : null,
      surahs,
    });
  }
  return result;
}

function safeCdnUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.hostname !== CDN_HOST ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash
    ) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Parse one files[variant] object from GET /v4/recitations/{code}/surahs/{n}. */
export function parseV4AudioFile(value: unknown, variant: V4AudioVariant): V4AudioFile | null {
  if (!record(value)) return null;
  const url = safeCdnUrl(value.url);
  if (!url) return null;

  const bytes = Number.isSafeInteger(value.bytes) && (value.bytes as number) > 0
    ? value.bytes as number
    : null;
  const sha256 = typeof value.sha256 === "string" && /^[a-f0-9]{64}$/i.test(value.sha256)
    ? value.sha256.toLowerCase()
    : null;
  const bitrateKbps = Number.isFinite(value.bitrate_kbps) && (value.bitrate_kbps as number) > 0
    ? value.bitrate_kbps as number
    : null;

  return { variant, url, bytes, sha256, bitrateKbps };
}

/** Parse the data envelope returned by GET /v4/recitations/{code}/surahs/{n}. */
export function parseV4SurahFiles(payload: unknown, expectedSurah: number): Partial<Record<V4AudioVariant, V4AudioFile>> {
  if (!Number.isInteger(expectedSurah) || expectedSurah < 1 || expectedSurah > 114) {
    throw new Error("رقم السورة غير صحيح.");
  }
  if (!record(payload) || !record(payload.data) || payload.data.surah !== expectedSurah || !record(payload.data.files)) {
    throw new Error("بيانات ملف التلاوة v4 غير متطابقة مع السورة المطلوبة.");
  }

  const files: Partial<Record<V4AudioVariant, V4AudioFile>> = {};
  for (const variant of VARIANTS) {
    const parsed = parseV4AudioFile(payload.data.files[variant], variant);
    if (parsed) files[variant] = parsed;
  }
  return files;
}
