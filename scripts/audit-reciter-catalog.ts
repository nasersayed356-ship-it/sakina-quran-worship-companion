import { audioUrl, fetchRecitations } from "../src/lib/recitations";

type ProbeResult = {
  moshafId: string;
  reciter: string;
  surah: number;
  method: "HEAD" | "GET_RANGE";
  status: number | null;
  ok: boolean;
  contentType: string | null;
  contentLength: string | null;
  error?: string;
};

const args = new Set(process.argv.slice(2));
const probeAll = args.has("--probe-all");
const probeSamples = args.has("--probe-samples") || probeAll;
const concurrency = 3;
const timeoutMs = 12_000;

function sampleSurahs(surahs: number[]) {
  if (!surahs.length) return [];
  const indexes = [0, Math.floor((surahs.length - 1) / 2), surahs.length - 1];
  return [...new Set(indexes.map((index) => surahs[index]).filter((value): value is number => value !== undefined))];
}

async function requestMetadata(url: string): Promise<Omit<ProbeResult, "moshafId" | "reciter" | "surah">> {
  let method: "HEAD" | "GET_RANGE" = "HEAD";
  let response: Response;
  try {
    response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(timeoutMs) });
    if ([403, 405, 501].includes(response.status)) {
      method = "GET_RANGE";
      response = await fetch(url, {
        method: "GET",
        headers: { Range: "bytes=0-0" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      await response.body?.cancel();
    }
    return {
      method,
      status: response.status,
      ok: response.ok,
      contentType: response.headers.get("content-type"),
      contentLength: response.headers.get("content-length"),
    };
  } catch (error) {
    return {
      method,
      status: null,
      ok: false,
      contentType: null,
      contentLength: null,
      error: error instanceof Error ? error.message : "Unknown network error",
    };
  }
}

async function mapLimit<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      const item = items[index];
      if (item === undefined) continue;
      results[index] = await task(item);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const reciters = await fetchRecitations();
  const targets = reciters.flatMap((reciter) => {
    const surahs = probeAll ? reciter.surahs : probeSamples ? sampleSurahs(reciter.surahs) : [];
    return surahs.map((surah) => ({ reciter, surah, url: audioUrl(reciter, surah) }));
  }).filter((item): item is typeof item & { url: string } => item.url !== null);

  const probes = probeSamples
    ? await mapLimit(targets, concurrency, async ({ reciter, surah, url }) => ({
        moshafId: reciter.id,
        reciter: reciter.name,
        surah,
        ...(await requestMetadata(url)),
      }))
    : [];

  const entries = reciters.map((reciter) => {
    const missing = Array.from({ length: 114 }, (_, index) => index + 1)
      .filter((surah) => !reciter.surahs.includes(surah));
    return {
      reciterId: reciter.reciterId,
      moshafId: reciter.moshafId,
      reciter: reciter.name,
      moshaf: reciter.moshafName,
      moshafType: reciter.moshafType,
      serverHost: new URL(reciter.server).hostname,
      listedSurahCount: reciter.surahs.length,
      declaredSurahTotal: reciter.declaredSurahTotal,
      declaredCountMatches: reciter.declaredSurahTotal === null
        ? null
        : reciter.declaredSurahTotal === reciter.surahs.length,
      isFull114: reciter.surahs.length === 114 && missing.length === 0,
      missingSurahs: missing,
    };
  });

  const failedProbes = probes.filter((probe) => !probe.ok);
  console.log(JSON.stringify({
    generatedAt: new Date().toISOString(),
    source: "MP3Quran API v3 (Arabic)",
    mode: probeAll ? "all-listed-surahs" : probeSamples ? "first-middle-last-samples" : "metadata-only",
    note: "No audio files are saved. Probes use HEAD, or a one-byte Range request when HEAD is rejected; response bodies are cancelled.",
    reciterCount: new Set(reciters.map((item) => item.reciterId)).size,
    moshafCount: entries.length,
    full114MoshafCount: entries.filter((item) => item.isFull114).length,
    metadataCountMismatch: entries.filter((item) => item.declaredCountMatches === false).length,
    audioProbeCount: probes.length,
    failedAudioProbeCount: failedProbes.length,
    entries,
    probes,
  }, null, 2));

  if (failedProbes.length) process.exitCode = 1;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown catalog audit error";
  console.error(JSON.stringify({ error: message, source: "MP3Quran API v3 (Arabic)" }));
  process.exitCode = 1;
});
