import { queryOptions } from "@tanstack/react-query";
import { normalizeSearch } from "@/lib/quran";

const RECITERS_API = "https://www.mp3quran.net/api/v3/reciters?language=ar";

export type Reciter = {
  /** MP3Quran moshaf ID; distinct from the parent reciter ID. */
  id: string;
  reciterId: number;
  moshafId: number;
  name: string;
  moshafName: string;
  server: string;
  surahs: number[];
  declaredSurahTotal: number | null;
  moshafType: number | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseSurahList(value: unknown): number[] {
  if (typeof value !== "string") return [];
  return [...new Set(value.split(",")
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number)
    .filter((surah) => Number.isInteger(surah) && surah >= 1 && surah <= 114))]
    .sort((a, b) => a - b);
}

function safeAudioServer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash || !(url.hostname === "mp3quran.net" || /^server[0-9]*\.mp3quran\.net$/.test(url.hostname))) return null;
    return url.href.endsWith("/") ? url.href : `${url.href}/`;
  } catch {
    return null;
  }
}

/** Converts the official v3 response into one selectable entry per moshaf/rewayah. */
export function parseRecitersResponse(payload: unknown): Reciter[] {
  if (!isRecord(payload) || !Array.isArray(payload.reciters)) {
    throw new Error("صيغة فهرس القراء غير متوقعة من MP3Quran.");
  }

  const entries: Reciter[] = [];
  // MP3Quran documents moshaf IDs as unique. Defensively ignore duplicate
  // IDs so malformed API data cannot create colliding React keys or routes.
  const seenMoshafIds = new Set<number>();
  for (const rawReciter of payload.reciters) {
    if (!isRecord(rawReciter) || !Number.isInteger(rawReciter.id) || (rawReciter.id as number) < 1 || typeof rawReciter.name !== "string" || !rawReciter.name.trim() || !Array.isArray(rawReciter.moshaf)) continue;
    for (const rawMoshaf of rawReciter.moshaf) {
      if (!isRecord(rawMoshaf) || !Number.isInteger(rawMoshaf.id) || (rawMoshaf.id as number) < 1 || typeof rawMoshaf.name !== "string" || !rawMoshaf.name.trim()) continue;
      const server = safeAudioServer(rawMoshaf.server);
      const surahs = parseSurahList(rawMoshaf.surah_list);
      if (!server || !surahs.length) continue;
      const moshafId = rawMoshaf.id as number;
      if (seenMoshafIds.has(moshafId)) continue;
      seenMoshafIds.add(moshafId);
      entries.push({
        id: String(moshafId),
        reciterId: rawReciter.id as number,
        moshafId,
        name: rawReciter.name,
        moshafName: rawMoshaf.name,
        server,
        surahs,
        declaredSurahTotal: typeof rawMoshaf.surah_total === "number" && Number.isInteger(rawMoshaf.surah_total) && rawMoshaf.surah_total >= 1 && rawMoshaf.surah_total <= 114 ? rawMoshaf.surah_total : null,
        moshafType: Number.isInteger(rawMoshaf.moshaf_type) ? rawMoshaf.moshaf_type as number : null,
      });
    }
  }

  if (!entries.length) throw new Error("لم يتضمن فهرس MP3Quran مصاحف صالحة للعرض.");
  return entries;
}

export async function fetchRecitations(signal?: AbortSignal): Promise<Reciter[]> {
  const response = await fetch(RECITERS_API, {
    headers: { Accept: "application/json" },
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) throw new Error(`تعذّر جلب فهرس القراء (HTTP ${response.status}).`);
  return parseRecitersResponse(await response.json());
}

export const recitationsQuery = queryOptions({
  queryKey: ["mp3quran", "reciters", "ar"],
  queryFn: ({ signal }) => fetchRecitations(signal),
  staleTime: 6 * 60 * 60 * 1000,
  gcTime: 24 * 60 * 60 * 1000,
  retry: 1,
  refetchOnWindowFocus: false,
});

export function reciterById(reciters: Reciter[], id: string) {
  return reciters.find((reciter) => reciter.id === id);
}

export type ReciterPerson = {
  id: number;
  name: string;
  recitations: Reciter[];
};

/** Group source records by the stable parent-reciter ID without merging distinct moshaf entries. */
export function groupRecitersByPerson(recitations: Reciter[]): ReciterPerson[] {
  const grouped = new Map<number, ReciterPerson>();
  for (const recitation of recitations) {
    const existing = grouped.get(recitation.reciterId);
    if (existing) {
      if (!existing.recitations.some((item) => item.id === recitation.id)) existing.recitations.push(recitation);
      continue;
    }
    grouped.set(recitation.reciterId, {
      id: recitation.reciterId,
      name: recitation.name,
      recitations: [recitation],
    });
  }
  return [...grouped.values()];
}

export function reciterPersonById(recitations: Reciter[], id: string): ReciterPerson | undefined {
  if (!/^\\d+$/.test(id)) return undefined;
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId < 1) return undefined;
  return groupRecitersByPerson(recitations).find((person) => person.id === numericId);
}

export function searchReciterPeople(people: ReciterPerson[], query: string): ReciterPerson[] {
  const normalized = normalizeSearch(query);
  if (!normalized) return people;
  return people.filter((person) =>
    normalizeSearch(person.name).includes(normalized) ||
    person.recitations.some((recitation) => normalizeSearch(recitation.moshafName).includes(normalized)));
}

export function searchReciters(reciters: Reciter[], query: string) {
  const normalized = normalizeSearch(query);
  if (!normalized) return reciters;
  return reciters.filter((reciter) =>
    normalizeSearch(reciter.name).includes(normalized) ||
    normalizeSearch(reciter.moshafName).includes(normalized));
}

export function audioUrl(reciter: Reciter, surah: number): string | null {
  if (!Number.isInteger(surah) || !reciter.surahs.includes(surah)) return null;
  // Re-validate at the URL boundary as defense in depth: callers should pass
  // parsed catalogue entries, but an unsafe/stale object must never create an
  // arbitrary media request.
  const server = safeAudioServer(reciter.server);
  if (!server) return null;
  return `${server}${String(surah).padStart(3, "0")}.mp3`;
}

export function nextAvailableSurah(reciter: Reciter, surah: number, step: -1 | 1) {
  const index = reciter.surahs.indexOf(surah);
  if (index < 0) return null;
  return reciter.surahs[index + step] ?? null;
}

export function audioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  return `${Math.floor(seconds / 60).toLocaleString("ar-EG-u-nu-arab")}:${Math.floor(seconds % 60).toLocaleString("ar-EG-u-nu-arab", { minimumIntegerDigits: 2 })}`;
}
