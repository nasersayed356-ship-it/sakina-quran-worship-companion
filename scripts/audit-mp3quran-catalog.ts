/**
 * Read-only MP3Quran v3 catalog audit.
 *
 * Run with: bun scripts/audit-mp3quran-catalog.ts
 * Does not modify application source or the local reciter catalog.
 */
import { RECITERS } from "../src/lib/recitations";

const API_URL = "https://www.mp3quran.net/api/v3/reciters?language=ar";
const TIMEOUT_MS = 15_000;
const MAX_PROBES_PER_MOSHAF = 3;

type ApiMoshaf = {
  id?: number;
  name?: string;
  server?: string;
  surah_total?: number;
  surah_list?: string;
};
type ApiReciter = {
  id?: number;
  name?: string;
  moshaf?: ApiMoshaf[];
};
type ApiResponse = { reciters?: ApiReciter[] };

function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
}

function parseSurahs(value: string | undefined): number[] {
  if (!value) return [];
  return [...new Set(value.split(",").map((part) => Number(part.trim())))].filter(
    (number) => Number.isInteger(number) && number >= 1 && number <= 114,
  ).sort((a, b) => a - b);
}

function serverMatchesLocalPath(server: string | undefined, localPath: string): boolean {
  if (!server) return false;
  try {
    const pathname = new URL(server).pathname.replace(/\/+$/, "");
    return pathname.endsWith(`/${localPath.replace(/^\/+|\/+$/g, "")}`);
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

async function probeAudio(url: string, surah: number, source: "api-server" | "app-cdn") {
  try {
    const response = await fetchWithTimeout(url, {
      headers: { Range: "bytes=0-1023" },
    });
    const result = {
      surah,
      source,
      url,
      status: response.status,
      contentType: response.headers.get("content-type"),
      contentRange: response.headers.get("content-range"),
      rangeSupported: response.status === 206 && /^bytes 0-1023\//i.test(response.headers.get("content-range") ?? ""),
      ok: (response.status === 200 || response.status === 206) &&
        /audio\/(mpeg|mp3)|application\/octet-stream/i.test(response.headers.get("content-type") ?? "") &&
        (response.status === 200 || /^bytes 0-1023\//i.test(response.headers.get("content-range") ?? "")),
    };
    await response.body?.cancel();
    return result;
  } catch (error) {
    return {
      surah,
      source,
      url,
      status: "NETWORK_ERROR",
      error: error instanceof Error ? error.message : String(error),
      ok: false,
    };
  }
}

async function main() {
  const response = await fetchWithTimeout(API_URL, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`MP3Quran API returned HTTP ${response.status}`);

  const payload = (await response.json()) as ApiResponse;
  if (!Array.isArray(payload.reciters)) {
    throw new Error("Unexpected MP3Quran API response: reciters[] is missing");
  }

  const apiReciters = payload.reciters;
  const report = RECITERS.map((local) => {
    const localName = normalize(local.name);
    const nameMatches = apiReciters.filter((remote) => {
      const remoteName = normalize(remote.name ?? "");
      return remoteName.length > 0 && (
        remoteName === localName ||
        remoteName.includes(localName) ||
        localName.includes(remoteName)
      );
    });
    const pathMatches = apiReciters.filter((remote) =>
      (remote.moshaf ?? []).some((moshaf) => serverMatchesLocalPath(moshaf.server, local.path)),
    );
    const candidateReciters = [...new Map(
      [...pathMatches, ...nameMatches].map((remote) => [remote.id ?? remote.name, remote]),
    ).values()];

    const matches = candidateReciters.map((remote) => {
      const allMoshaf = (remote.moshaf ?? []).map((moshaf) => ({
        moshafId: moshaf.id,
        name: moshaf.name,
        server: moshaf.server,
        surahTotal: moshaf.surah_total,
        surahs: parseSurahs(moshaf.surah_list),
        matchesLocalPath: serverMatchesLocalPath(moshaf.server, local.path),
      }));
      return {
        apiReciterId: remote.id,
        apiName: remote.name,
        matchedByName: nameMatches.includes(remote),
        matchedByPath: pathMatches.includes(remote),
        selectedLocalMoshaf: allMoshaf.find((moshaf) => moshaf.matchesLocalPath) ?? null,
        otherMoshaf: allMoshaf.filter((moshaf) => !moshaf.matchesLocalPath),
      };
    });

    const selected = matches.find((match) => match.selectedLocalMoshaf)?.selectedLocalMoshaf ?? null;
    const sourceSurahs = selected?.surahs ?? [];
    const missingFromSource = local.surahs.filter((surah) => !sourceSurahs.includes(surah));
    const extraInSource = sourceSurahs.filter((surah) => !local.surahs.includes(surah));

    return {
      localId: local.id,
      localName: local.name,
      localPath: local.path,
      localSurahCount: local.surahs.length,
      localCoverageVerified: local.coverageVerified,
      matchCount: matches.length,
      matches,
      selectedLocalMoshaf: selected,
      coverageComparison: selected ? {
        apiSurahCount: sourceSurahs.length,
        apiSurahTotal: selected.surahTotal,
        localMissingFromApi: missingFromSource,
        apiExtraNotInLocal: extraInSource,
        exactListMatch: missingFromSource.length === 0 && extraInSource.length === 0,
      } : null,
    };
  });

  const probeResults: Array<Record<string, unknown>> = [];
  for (const entry of report) {
    const moshaf = entry.selectedLocalMoshaf;
    if (!moshaf?.server || moshaf.surahs.length === 0) continue;
    const candidates = [...new Set([
      moshaf.surahs[0],
      moshaf.surahs[Math.floor((moshaf.surahs.length - 1) / 2)],
      moshaf.surahs[moshaf.surahs.length - 1],
    ])].slice(0, MAX_PROBES_PER_MOSHAF);
    for (const surah of candidates) {
      const fileName = `${String(surah).padStart(3, "0")}.mp3`;
      const apiBase = moshaf.server.endsWith("/") ? moshaf.server : `${moshaf.server}/`;
      const appUrl = `https://cdn.mp3quran.net/audio/${entry.localPath}/${fileName}`;
      const probeMeta = {
        localId: entry.localId,
        apiReciterId: entry.matches.find((match) => match.selectedLocalMoshaf)?.apiReciterId,
        moshafId: moshaf.moshafId,
      };
      probeResults.push({ ...probeMeta, ...(await probeAudio(`${apiBase}${fileName}`, surah, "api-server")) });
      probeResults.push({ ...probeMeta, ...(await probeAudio(appUrl, surah, "app-cdn")) });
    }
  }

  const unmatched = report.filter((entry) => entry.matches.length === 0).map((entry) => entry.localId);
  const missingLocalPath = report
    .filter((entry) => !entry.selectedLocalMoshaf)
    .map((entry) => ({ localId: entry.localId, localPath: entry.localPath, matchedNames: entry.matches.map((match) => match.apiName) }));
  const ambiguousNames = report
    .filter((entry) => entry.matches.length > 1)
    .map((entry) => ({ localId: entry.localId, candidates: entry.matches.map((match) => ({ id: match.apiReciterId, name: match.apiName, pathMatch: match.matchedByPath })) }));

  console.log(JSON.stringify({
    generatedAt: new Date().toISOString(),
    apiUrl: API_URL,
    apiReciterCount: apiReciters.length,
    localReciterCount: RECITERS.length,
    unmatchedLocalReciters: unmatched,
    missingLocalPath,
    ambiguousNameMatches: ambiguousNames,
    reciters: report,
    audioProbes: probeResults,
    notes: [
      "Exact API server-path match selects the local moshaf; other recitations by the same reciter are not treated as path errors.",
      "Name matching is advisory. Any name-only match without an exact server-path match requires manual review.",
      "Range probes test up to three files per selected moshaf on both the API server and the exact CDN URL generated by the app; they do not prove full playback or full catalog availability.",
      "This audit writes no application source or user data and never changes the local reciter catalog.",
    ],
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
