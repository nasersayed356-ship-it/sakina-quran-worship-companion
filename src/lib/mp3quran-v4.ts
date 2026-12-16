import { queryOptions } from "@tanstack/react-query";
import { normalizeSearch } from "@/lib/quran";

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

/**
 * A prepared v4 playback candidate. This is created only after the caller has
 * fetched per-surah metadata and selected a validated audio variant. Its
 * recitation code remains the identity; it is never converted into a v3 moshaf.
 */
export type V4PlaybackSelection = {
  recitationCode: string;
  reciterCode: string;
  reciterName: string | null;
  surah: number;
  riwayahs: string[];
  style: V4RecitationStyle | null;
  audioFile: V4AudioFile;
};

/** Build a playback candidate without guessing names or accepting unchecked URLs. */
export function createV4PlaybackSelection(
  recitation: V4Recitation,
  reciter: V4Reciter | null,
  surah: number,
  candidate: V4AudioFile,
): V4PlaybackSelection {
  if (!validCode(recitation.code)) throw new Error("رمز التلاوة غير صالح.");
  const reciterCode = recitation.code.split("/")[0] ?? "";
  if (reciter && reciter.code !== reciterCode) {
    throw new Error("هوية القارئ لا تطابق رمز مجموعة التلاوة.");
  }
  if (!Number.isInteger(surah) || !recitation.surahs.includes(surah)) {
    throw new Error("السورة غير مدرجة ضمن تغطية مجموعة التلاوة.");
  }
  const audioFile = parseV4AudioFile({
    url: candidate.url,
    bytes: candidate.bytes,
    sha256: candidate.sha256,
    bitrate_kbps: candidate.bitrateKbps,
  }, candidate.variant);
  if (!audioFile) throw new Error("رابط الملف الصوتي غير صالح أو خارج نطاق الخوادم المعتمدة.");
  return {
    recitationCode: recitation.code,
    reciterCode,
    reciterName: reciter?.name ?? null,
    surah,
    riwayahs: [...recitation.riwayahs],
    style: recitation.style,
    audioFile,
  };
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
      !(url.hostname === CDN_HOST || /^server[0-9]+\.mp3quran\.net$/.test(url.hostname)) ||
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
  if (Object.keys(files).length === 0) {
    const describe = (value: unknown, depth = 0): unknown => {
      if (value === null) return { type: "null" };
      if (Array.isArray(value)) {
        return {
          type: "array",
          length: value.length,
          ...(depth < 3 ? { sample: value.slice(0, 2).map((entry) => describe(entry, depth + 1)) } : {}),
        };
      }
      if (record(value)) {
        const keys = Object.keys(value).sort();
        return {
          type: "object",
          keys,
          ...(depth < 3 ? {
            fields: Object.fromEntries(keys.map((key) => [
              key,
              key === "url" && typeof value[key] === "string"
                ? (() => {
                    try { return { type: "string", host: new URL(value[key] as string).hostname }; }
                    catch { return { type: "string", validUrl: false }; }
                  })()
                : describe(value[key], depth + 1),
            ])),
          } : {}),
        };
      }
      return { type: typeof value };
    };
    const fileShapes = Object.fromEntries(Object.entries(payload.data.files).map(([key, value]) => [key, describe(value)]));
    throw new Error(
      `لم تُرجع واجهة السورة أي نسخة صوتية معروفة قابلة للتحليل (fileKeys=${Object.keys(payload.data.files).sort().join(",")}; shapes=${JSON.stringify(fileShapes)}).`,
    );
  }
  return files;
}

const V4_API_ORIGIN = "https://api.mp3quran.net";
const V4_RECITATIONS_URL = `${V4_API_ORIGIN}/v4/recitations`;

export type V4FileIntegrity = {
  bytes: number | null;
  sha256: string | null;
};

export type V4SurahIntegrity = {
  surah: number;
  files: Partial<Record<V4AudioVariant, V4FileIntegrity>>;
};

/**
 * Parse GET /v4/recitations/{code}/surahs?all=true.
 * The list envelope contains one row per available surah; each row groups
 * byte counts and SHA-256 digests by the documented audio tier.
 */
export function parseV4AllSurahFiles(
  payload: unknown,
  expectedSurahs?: number[],
): V4SurahIntegrity[] {
  if (!record(payload) || !Array.isArray(payload.data)) {
    throw new Error("صيغة بيانات ملفات السور v4 غير متوقعة.");
  }

  const rows: V4SurahIntegrity[] = [];
  const seen = new Set<number>();
  for (const item of payload.data) {
    if (!record(item) || !Number.isInteger(item.surah) ||
      (item.surah as number) < 1 || (item.surah as number) > 114 ||
      !record(item.files)) {
      throw new Error("أحد صفوف بيانات ملفات السور v4 غير صالح.");
    }

    const surah = item.surah as number;
    if (seen.has(surah)) throw new Error("تكرّر رقم سورة في بيانات الملفات v4.");
    seen.add(surah);

    const files: Partial<Record<V4AudioVariant, V4FileIntegrity>> = {};
    for (const variant of VARIANTS) {
      const raw = item.files[variant];
      if (raw === undefined || raw === null) continue;
      if (!record(raw)) {
        throw new Error(`بيانات النسخة ${variant} غير صالحة للسورة ${surah}.`);
      }
      const bytes = raw.bytes === null || raw.bytes === undefined
        ? null
        : Number.isSafeInteger(raw.bytes) && (raw.bytes as number) > 0
          ? raw.bytes as number
          : null;
      const sha256 = raw.sha256 === null || raw.sha256 === undefined
        ? null
        : typeof raw.sha256 === "string" && /^[a-f0-9]{64}$/i.test(raw.sha256)
          ? raw.sha256.toLowerCase()
          : null;
      if ((raw.bytes !== null && raw.bytes !== undefined && bytes === null) ||
        (raw.sha256 !== null && raw.sha256 !== undefined && sha256 === null)) {
        throw new Error(`قيمة bytes أو SHA-256 غير صالحة للسورة ${surah}، النسخة ${variant}.`);
      }
      files[variant] = { bytes, sha256 };
    }
    if (Object.keys(files).length === 0) {
      throw new Error("لا توجد بيانات نسخ صوتية معروفة لملفات السورة.");
    }
    rows.push({ surah, files });
  }

  rows.sort((a, b) => a.surah - b.surah);
  if (expectedSurahs) {
    if (!Array.isArray(expectedSurahs) ||
      expectedSurahs.some((n) => !Number.isInteger(n) || n < 1 || n > 114) ||
      new Set(expectedSurahs).size !== expectedSurahs.length) {
      throw new Error("قائمة السور المتوقعة غير صالحة.");
    }
    const expected = [...expectedSurahs].sort((a, b) => a - b);
    if (expected.length !== rows.length || expected.some((n, i) => rows[i]?.surah !== n)) {
      throw new Error("تغطية ملفات السور لا تطابق فهرس التلاوة.");
    }
  }
  return rows;
}

/** Fetch the provider's bulk integrity manifest; this never requests audio bytes. */
export async function fetchV4AllSurahFiles(
  code: string,
  expectedSurahs: number[],
  fetcher: V4Fetch = fetch,
  signal?: AbortSignal,
): Promise<V4SurahIntegrity[]> {
  if (!validCode(code)) throw new Error("رمز التلاوة غير صالح.");
  if (!Array.isArray(expectedSurahs) ||
    expectedSurahs.some((n) => !Number.isInteger(n) || n < 1 || n > 114) ||
    new Set(expectedSurahs).size !== expectedSurahs.length) {
    throw new Error("قائمة السور المتوقعة غير صالحة.");
  }

  const url = `${V4_API_ORIGIN}/v4/recitations/${code}/surahs?all=true`;
  const response = await fetcher(url, {
    headers: { Accept: "application/json" },
    redirect: "error",
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) {
    throw new Error(`تعذّر جلب بيان سلامة ملفات التلاوة v4 (HTTP ${response.status}).`);
  }
  return parseV4AllSurahFiles(await response.json(), expectedSurahs);
}

/** Fetch metadata for one surah of one stable recitation identity. */
export async function fetchV4SurahFiles(
  code: string,
  surah: number,
  fetcher: V4Fetch = fetch,
  signal?: AbortSignal,
): Promise<Partial<Record<V4AudioVariant, V4AudioFile>>> {
  if (!validCode(code)) throw new Error("رمز التلاوة غير صالح.");
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    throw new Error("رقم السورة غير صحيح.");
  }

  const url = `${V4_API_ORIGIN}/v4/recitations/${code}/surahs/${surah}`;
  const response = await fetcher(url, {
    headers: { Accept: "application/json" },
    redirect: "error",
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) {
    throw new Error(`تعذّر جلب بيانات ملف التلاوة v4 (HTTP ${response.status}).`);
  }
  return parseV4SurahFiles(await response.json(), surah);
}

export type V4FetchResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

export type V4Fetch = (input: string, init?: RequestInit) => Promise<V4FetchResponse>;

/**
 * Fetch every catalogue page while treating links.next as opaque.
 * Relative next links are resolved against the API origin without rebuilding
 * their path or opaque cursor.
 */
export async function fetchAllV4Recitations(fetcher: V4Fetch = fetch, signal?: AbortSignal): Promise<V4Recitation[]> {
  const entries: V4Recitation[] = [];
  const seenCodes = new Set<string>();
  const visited = new Set<string>();
  let next: string | null = V4_RECITATIONS_URL;

  while (next) {
    let normalizedUrl: URL;
    try {
      normalizedUrl = new URL(next, V4_API_ORIGIN);
    } catch {
      throw new Error("رابط الصفحة التالية في فهرس التلاوات غير صالح.");
    }
    if (
      normalizedUrl.protocol !== "https:" ||
      normalizedUrl.origin !== V4_API_ORIGIN ||
      normalizedUrl.username ||
      normalizedUrl.password
    ) {
      throw new Error("رابط الصفحة التالية خارج نطاق واجهة MP3Quran المعتمدة.");
    }
    if (visited.has(normalizedUrl.href)) {
      throw new Error("توقّف تصفح فهرس التلاوات بسبب تكرار رابط الصفحة.");
    }
    if (visited.size >= 100) {
      throw new Error("تجاوز فهرس التلاوات الحد الآمن لعدد الصفحات.");
    }
    visited.add(normalizedUrl.href);

    const response = await fetcher(normalizedUrl.href, {
      headers: { Accept: "application/json" },
      redirect: "error",
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) {
      throw new Error(`تعذّر جلب فهرس التلاوات v4 (HTTP ${response.status}).`);
    }

    const payload: unknown = await response.json();
    const pageEntries = parseV4Recitations(payload);
    for (const entry of pageEntries) {
      if (seenCodes.has(entry.code)) continue;
      seenCodes.add(entry.code);
      entries.push(entry);
    }

    if (!record(payload) || !record(payload.links)) {
      next = null;
    } else if (payload.links.next === null || payload.links.next === undefined || payload.links.next === "") {
      next = null;
    } else if (typeof payload.links.next === "string") {
      next = payload.links.next;
    } else {
      throw new Error("رابط الصفحة التالية في فهرس التلاوات غير متوقع.");
    }
  }

  return entries;
}


/** Separate cached query for controlled catalogue comparison; it does not replace v3 playback. */


export type V4Reciter = {
  code: string;
  name: string;
  nameLatin: string | null;
};

/** Render only explicitly recognized riwayah codes in Arabic; preserve unknown API codes verbatim. */
export function formatV4Riwayah(code: string): string {
  const labels: Record<string, string> = {
    hafs_an_asim: "حفص عن عاصم",
    warsh_an_nafi: "ورش عن نافع",
    qalun_an_nafi: "قالون عن نافع",
  };
  return labels[code] ?? code;
}

/** Translate known catalogue style identifiers without guessing unknown values. */
export function formatV4Style(style: V4RecitationStyle | null): string {
  if (!style) return "غير محدد";
  const labels: Record<V4RecitationStyle, string> = {
    murattal: "مرتّل",
    mujawwad: "مجوّد",
    muallim: "معلّم",
    featured: "مختارة",
    archival: "أرشيفية",
  };
  return labels[style];
}

/** Search localized reciter names and recitation metadata consistently with the v3 library. */
export function searchV4Recitations(
  recitations: V4Recitation[],
  reciters: V4Reciter[],
  query: string,
): V4Recitation[] {
  const normalizedQuery = normalizeSearch(query);
  const reciterByCode = new Map(reciters.map((reciter) => [reciter.code, reciter]));
  return recitations.filter((entry) => {
    const reciterCode = entry.code.split("/")[0] ?? "";
    const reciter = reciterByCode.get(reciterCode);
    const searchable = [
      entry.code,
      reciter?.name ?? "",
      reciter?.nameLatin ?? "",
      ...entry.riwayahs,
      entry.style ?? "",
    ].join(" ");
    return normalizeSearch(searchable).includes(normalizedQuery);
  });
}

/** Parse localized reciter identities; never infer a person's name from a code. */
export function parseV4Reciters(payload: unknown): V4Reciter[] {
  if (!record(payload) || !Array.isArray(payload.data)) {
    throw new Error("صيغة فهرس القراء v4 غير متوقعة.");
  }
  const seen = new Set<string>();
  const result: V4Reciter[] = [];
  for (const item of payload.data) {
    if (!record(item) ||
      typeof item.code !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.code) ||
      seen.has(item.code) ||
      typeof item.name !== "string" ||
      !item.name.trim()) continue;
    seen.add(item.code);
    result.push({
      code: item.code,
      name: item.name.trim(),
      nameLatin: typeof item.name_latin === "string" && item.name_latin.trim()
        ? item.name_latin.trim()
        : null,
    });
  }
  return result;
}

/** Fetch the Arabic-localized reciter identities, following opaque API cursors. */
export async function fetchAllV4Reciters(fetcher: V4Fetch = fetch, signal?: AbortSignal): Promise<V4Reciter[]> {
  const entries: V4Reciter[] = [];
  const seenCodes = new Set<string>();
  const visited = new Set<string>();
  let next: string | null = `${V4_API_ORIGIN}/v4/reciters?locale=ar`;

  while (next) {
    let normalizedUrl: URL;
    try {
      normalizedUrl = new URL(next, V4_API_ORIGIN);
    } catch {
      throw new Error("رابط الصفحة التالية في فهرس القراء غير صالح.");
    }
    if (normalizedUrl.protocol !== "https:" || normalizedUrl.origin !== V4_API_ORIGIN ||
      normalizedUrl.username || normalizedUrl.password) {
      throw new Error("رابط الصفحة التالية في فهرس القراء خارج نطاق واجهة MP3Quran المعتمدة.");
    }
    if (visited.has(normalizedUrl.href)) throw new Error("توقّف تصفح فهرس القراء بسبب تكرار رابط الصفحة.");
    if (visited.size >= 100) throw new Error("تجاوز فهرس القراء الحد الآمن لعدد الصفحات.");
    visited.add(normalizedUrl.href);

    const response = await fetcher(normalizedUrl.href, {
      headers: { Accept: "application/json", "Accept-Language": "ar" },
      redirect: "error",
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) throw new Error(`تعذّر جلب فهرس القراء v4 (HTTP ${response.status}).`);
    const payload: unknown = await response.json();
    for (const entry of parseV4Reciters(payload)) {
      if (seenCodes.has(entry.code)) continue;
      seenCodes.add(entry.code);
      entries.push(entry);
    }
    if (!record(payload) || !record(payload.links) ||
      payload.links.next === null || payload.links.next === undefined || payload.links.next === "") {
      next = null;
    } else if (typeof payload.links.next === "string") {
      next = payload.links.next;
    } else {
      throw new Error("رابط الصفحة التالية في فهرس القراء غير متوقع.");
    }
  }
  return entries;
}

export const v4RecitersQuery = queryOptions({
  queryKey: ["mp3quran", "v4", "reciters", "ar"],
  queryFn: ({ signal }) => fetchAllV4Reciters(fetch, signal),
  staleTime: 6 * 60 * 60 * 1000,
  gcTime: 24 * 60 * 60 * 1000,
  retry: 1,
  refetchOnWindowFocus: false,
});

export const v4RecitationsQuery = queryOptions({
  queryKey: ["mp3quran", "v4", "recitations"],
  queryFn: ({ signal }) => fetchAllV4Recitations(fetch, signal),
  staleTime: 6 * 60 * 60 * 1000,
  gcTime: 24 * 60 * 60 * 1000,
  retry: 1,
  refetchOnWindowFocus: false,
});

/** Query factory for one selected v4 recitation/surah manifest; metadata only, never audio bytes. */
export function v4SurahFilesQuery(code: string, surah: number) {
  return queryOptions({
    queryKey: ["mp3quran", "v4", "recitation", code, "surah", surah, "files"] as const,
    queryFn: ({ signal }) => fetchV4SurahFiles(code, surah, fetch, signal),
    staleTime: 60 * 60 * 1000,
    gcTime: 6 * 60 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
