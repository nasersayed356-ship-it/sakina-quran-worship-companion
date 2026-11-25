/**
 * Read-only MP3Quran v3 catalog audit.
 *
 * Run with: bun scripts/audit-mp3quran-catalog.ts
 * This script never writes application data or changes the local reciter catalog.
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

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

async function probeAudio(server: string, surah: number) {
  const base = server.endsWith("/") ? server : `${server}/`;
  const url = `${base}${String(surah).padStart(3, "0")}.mp3`;
  try {
    const response = await fetchWithTimeout(url, {
      headers: { Range: "bytes=0-1023" },
    });
    const result = {
      surah,
      status: response.status,
      contentType: response.headers.get("content-type"),
      contentRange: response.headers.get("content-range"),
      acceptedRange: response.headers.get("accept-ranges"),
      ok: response.ok && /audio\/(mpeg|mp3)|application\/octet-stream/i.test(
        response.headers.get("content-type") ?? "",
      ),
    };
    await response.body?.cancel();
    return result;
  } catch (error) {
    return {
      surah,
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
  if (!response.ok) {
    throw new Error(`MP3Quran API returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as ApiResponse;
  if (!Array.isArray(payload.reciters)) {
    throw new Error("Unexpected MP3Quran API response: reciters[] is missing");
  }

  const apiReciters = payload.reciters;
  const report = RECITERS.map((local) => {
    const localName = normalize(local.name);
    const matches = apiReciters.filter((remote) => {
      const remoteName = normalize(remote.name ?? "");
      return remoteName === localName || remoteName.includes(localName) || localName.includes(remoteName);
    });
    return {
      localId: local.id,
      localName: local.name,
      localPath: local.path,
      localSurahCount: local.surahs.length,
      localCoverageVerified: local.coverageVerified,
      matches: matches.map((remote) => ({
        apiReciterId: remote.id,
        apiName: remote.name,
        moshaf: (remote.moshaf ?? []).map((moshaf) => ({
          moshafId: moshaf.id,
          name: moshaf.name,
          server: moshaf.server,
          surahTotal: moshaf.surah_total,
          surahs: parseSurahs(moshaf.surah_list),
          matchesLocalPath: (moshaf.server ?? "").includes(local.path),
        })),
      })),
    };
  });

  const probeResults: Array<Record<string, unknown>> = [];
  for (const entry of report) {
    for (const match of entry.matches) {
      for (const moshaf of match.moshaf) {
        if (!moshaf.server || moshaf.surahs.length === 0) continue;
        const candidates = [...new Set([
          moshaf.surahs[0],
          moshaf.surahs[Math.floor((moshaf.surahs.length - 1) / 2)],
          moshaf.surahs[moshaf.surahs.length - 1],
          ...(entry.localId === "hazza" ? [8, 12, 17, 21, 22, 43, 45, 46] : []),
        ])].filter((surah) => moshaf.surahs.includes(surah)).slice(0, MAX_PROBES_PER_MOSHAF);
        for (const surah of candidates) {
          probeResults.push({
            localId: entry.localId,
            apiReciterId: match.apiReciterId,
            moshafId: moshaf.moshafId,
            server: moshaf.server,
            ...(await probeAudio(moshaf.server, surah)),
          });
        }
      }
    }
  }

  const unmatched = report.filter((entry) => entry.matches.length === 0).map((entry) => entry.localId);
  const pathMismatches = report.flatMap((entry) =>
    entry.matches.flatMap((match) =>
      match.moshaf
        .filter((moshaf) => moshaf.server && !moshaf.matchesLocalPath)
        .map((moshaf) => ({
          localId: entry.localId,
          localPath: entry.localPath,
          apiServer: moshaf.server,
          apiMoshafId: moshaf.moshafId,
          apiMoshafName: moshaf.name,
        })),
    ),
  );

  console.log(JSON.stringify({
    generatedAt: new Date().toISOString(),
    apiUrl: API_URL,
    apiReciterCount: apiReciters.length,
    localReciterCount: RECITERS.length,
    unmatchedLocalReciters: unmatched,
    pathMismatches,
    reciters: report,
    audioProbes: probeResults,
    notes: [
      "Name matching is advisory; manually verify ambiguous matches and riwayah/moshaf before changing production data.",
      "Range probes sample only up to three surahs per moshaf and do not prove full catalog availability.",
      "No application files or data are modified by this audit.",
    ],
  }, null, 2));

  if (unmatched.length > 0) process.exitCode = 2;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
