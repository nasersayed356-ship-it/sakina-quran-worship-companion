import { fetchRecitations } from "../src/lib/recitations";
import { fetchAllV4Recitations, fetchAllV4Reciters } from "../src/lib/mp3quran-v4";

function normalizeArabicName(value: string): string {
  return value.normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function difference(left: number[], right: number[]): number[] {
  const set = new Set(right);
  return left.filter((value) => !set.has(value));
}

async function main() {
  const [v3Moshafs, v4Reciters, v4Recitations] = await Promise.all([
    fetchRecitations(),
    fetchAllV4Reciters(),
    fetchAllV4Recitations(),
  ]);

  const v3Identities = new Map<number, { name: string; normalized: string }>();
  for (const item of v3Moshafs) {
    v3Identities.set(item.reciterId, { name: item.name, normalized: normalizeArabicName(item.name) });
  }

  const identityMatches = v4Reciters.map((v4) => {
    const normalized = normalizeArabicName(v4.name);
    const candidates = [...v3Identities.entries()]
      .filter(([, identity]) => identity.normalized === normalized)
      .map(([reciterId, identity]) => ({ reciterId, name: identity.name }));
    return {
      v4ReciterCode: v4.code,
      v4Name: v4.name,
      v4NameLatin: v4.nameLatin,
      matchStatus: candidates.length === 1 ? "exact-arabic-name" : candidates.length > 1 ? "ambiguous" : "unmatched",
      v3Candidates: candidates,
    };
  });

  const recitationsByV4Reciter = new Map<string, typeof v4Recitations>();
  for (const recitation of v4Recitations) {
    const reciterCode = recitation.code.split("/")[0] ?? "";
    recitationsByV4Reciter.set(reciterCode, [
      ...(recitationsByV4Reciter.get(reciterCode) ?? []),
      recitation,
    ]);
  }

  const comparisons = identityMatches.flatMap((identity) => {
    if (identity.matchStatus !== "exact-arabic-name" || identity.v3Candidates.length !== 1) return [];
    const v3ReciterId = identity.v3Candidates[0]!.reciterId;
    const v3Entries = v3Moshafs.filter((item) => item.reciterId === v3ReciterId);
    const v4Entries = recitationsByV4Reciter.get(identity.v4ReciterCode) ?? [];
    return v3Entries.map((v3) => ({
      v3ReciterId: v3.reciterId,
      v3MoshafId: v3.moshafId,
      v3ReciterName: v3.name,
      v3MoshafName: v3.moshafName,
      v3MoshafType: v3.moshafType,
      v3SurahCount: v3.surahs.length,
      v3MissingSurahs: difference(Array.from({ length: 114 }, (_, i) => i + 1), v3.surahs),
      v4ReciterCode: identity.v4ReciterCode,
      v4Recitations: v4Entries.map((v4) => ({
        code: v4.code,
        style: v4.style,
        riwayahs: v4.riwayahs,
        complete: v4.complete,
        surahCount: v4.surahs.length,
        missingSurahs: difference(Array.from({ length: 114 }, (_, i) => i + 1), v4.surahs),
        onlyInV3: difference(v3.surahs, v4.surahs),
        onlyInV4: difference(v4.surahs, v3.surahs),
      })),
      note: "v3 moshaf type/name is not assumed to equal a v4 riwayah/style; human review is required.",
    }));
  });

  console.log(JSON.stringify({
    generatedAt: new Date().toISOString(),
    sources: {
      v3: "MP3Quran API v3 Arabic reciter/moshaf catalogue",
      v4: "MP3Quran API v4 Arabic reciter and recitation catalogues",
    },
    method: "Exact normalized Arabic-name matching only; no transliteration guessing or fuzzy identity matching.",
    counts: {
      v3Reciters: v3Identities.size,
      v3Moshafs: v3Moshafs.length,
      v4Reciters: v4Reciters.length,
      v4Recitations: v4Recitations.length,
      exactIdentityMatches: identityMatches.filter((item) => item.matchStatus === "exact-arabic-name").length,
      ambiguousIdentityMatches: identityMatches.filter((item) => item.matchStatus === "ambiguous").length,
      unmatchedV4Reciters: identityMatches.filter((item) => item.matchStatus === "unmatched").length,
      v3MoshafsCompared: comparisons.length,
    },
    identityMatches,
    comparisons,
    limitations: [
      "A matching name is a candidate identity link, not proof that two recordings are the same recitation.",
      "Different v4 recitation codes, styles, and riwayahs remain separate records.",
      "v3 does not expose a structured riwayah/style field in this adapter; no such value is inferred from moshaf names or type IDs.",
      "This report reads metadata only and does not download audio or establish redistribution rights.",
      "The v3 parser currently filters duplicate moshaf IDs before this report can enumerate source-level ID collisions.",
    ],
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    error: error instanceof Error ? error.message : "Unknown catalogue comparison error",
    source: "MP3Quran v3/v4 metadata comparison",
  }));
  process.exitCode = 1;
});
