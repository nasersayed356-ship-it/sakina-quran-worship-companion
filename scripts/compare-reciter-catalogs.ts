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

function missingSurahs(surahs: number[]): number[] {
  const present = new Set(surahs);
  return Array.from({ length: 114 }, (_, index) => index + 1)
    .filter((surah) => !present.has(surah));
}

function summarizeV4Recitation(item: (typeof v4RecitationsPlaceholder)[number]) {
  return {
    code: item.code,
    style: item.style,
    riwayahs: item.riwayahs,
    complete: item.complete,
    surahCount: item.surahs.length,
    missingSurahs: missingSurahs(item.surahs),
  };
}

// Type-only placeholder keeps the serializer tied to the adapter's inferred shape.
const v4RecitationsPlaceholder = [] as Awaited<ReturnType<typeof fetchAllV4Recitations>>;

async function main() {
  const [v3Moshafs, v4Reciters, v4Recitations] = await Promise.all([
    fetchRecitations(),
    fetchAllV4Reciters(),
    fetchAllV4Recitations(),
  ]);

  const v3Identities = new Map<number, { name: string; normalized: string }>();
  for (const item of v3Moshafs) {
    v3Identities.set(item.reciterId, {
      name: item.name,
      normalized: normalizeArabicName(item.name),
    });
  }

  const v3ByNormalizedName = new Map<string, Array<{ reciterId: number; name: string }>>();
  for (const [reciterId, identity] of v3Identities) {
    const candidates = v3ByNormalizedName.get(identity.normalized) ?? [];
    candidates.push({ reciterId, name: identity.name });
    v3ByNormalizedName.set(identity.normalized, candidates);
  }

  const v4ByNormalizedName = new Map<string, typeof v4Reciters>();
  for (const reciter of v4Reciters) {
    const normalized = normalizeArabicName(reciter.name);
    v4ByNormalizedName.set(normalized, [
      ...(v4ByNormalizedName.get(normalized) ?? []),
      reciter,
    ]);
  }

  const identityMatches = v4Reciters.map((v4) => {
    const candidates = v3ByNormalizedName.get(normalizeArabicName(v4.name)) ?? [];
    return {
      v4ReciterCode: v4.code,
      v4Name: v4.name,
      v4NameLatin: v4.nameLatin,
      matchStatus: candidates.length === 1
        ? "exact-arabic-name"
        : candidates.length > 1 ? "ambiguous" : "unmatched",
      v3Candidates: candidates,
    };
  });

  const reverseIdentityMatches = [...v3Identities.entries()].map(([reciterId, identity]) => {
    const candidates = v4ByNormalizedName.get(identity.normalized) ?? [];
    return {
      v3ReciterId: reciterId,
      v3Name: identity.name,
      matchStatus: candidates.length === 1
        ? "exact-arabic-name"
        : candidates.length > 1 ? "ambiguous" : "unmatched",
      v4Candidates: candidates.map((item) => ({
        code: item.code,
        name: item.name,
        nameLatin: item.nameLatin,
      })),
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

  const v3MoshafsByReciter = new Map<number, typeof v3Moshafs>();
  for (const moshaf of v3Moshafs) {
    v3MoshafsByReciter.set(moshaf.reciterId, [
      ...(v3MoshafsByReciter.get(moshaf.reciterId) ?? []),
      moshaf,
    ]);
  }

  const reciterCatalogues = identityMatches.flatMap((identity) => {
    if (identity.matchStatus !== "exact-arabic-name" || identity.v3Candidates.length !== 1) return [];
    const v3ReciterId = identity.v3Candidates[0]!.reciterId;
    const v3Entries = v3MoshafsByReciter.get(v3ReciterId) ?? [];
    const v4Entries = recitationsByV4Reciter.get(identity.v4ReciterCode) ?? [];
    return [{
      v3ReciterId,
      v3ReciterName: identity.v3Candidates[0]!.name,
      v4ReciterCode: identity.v4ReciterCode,
      v4ReciterName: identity.v4Name,
      v3Moshafs: v3Entries.map((item) => ({
        moshafId: item.moshafId,
        name: item.moshafName,
        typeId: item.moshafType,
        surahCount: item.surahs.length,
        missingSurahs: missingSurahs(item.surahs),
      })),
      v4Recitations: v4Entries.map(summarizeV4Recitation),
    }];
  });

  // Preserve unmatched identities as inspectable records instead of dropping
  // their catalogue rows from the comparison report.
  const unmatchedV4ReciterCatalogues = identityMatches
    .filter((identity) => identity.matchStatus !== "exact-arabic-name")
    .map((identity) => ({
      v4ReciterCode: identity.v4ReciterCode,
      v4ReciterName: identity.v4Name,
      matchStatus: identity.matchStatus,
      v3Candidates: identity.v3Candidates,
      v4Recitations: (recitationsByV4Reciter.get(identity.v4ReciterCode) ?? [])
        .map(summarizeV4Recitation),
    }));

  const unmatchedV3ReciterCatalogues = reverseIdentityMatches
    .filter((identity) => identity.matchStatus !== "exact-arabic-name")
    .map((identity) => ({
      v3ReciterId: identity.v3ReciterId,
      v3ReciterName: identity.v3Name,
      matchStatus: identity.matchStatus,
      v4Candidates: identity.v4Candidates,
      v3Moshafs: (v3MoshafsByReciter.get(identity.v3ReciterId) ?? []).map((item) => ({
        moshafId: item.moshafId,
        name: item.moshafName,
        typeId: item.moshafType,
        surahCount: item.surahs.length,
        missingSurahs: missingSurahs(item.surahs),
      })),
    }));

  const styleCounts = Object.fromEntries(
    [...new Set(v4Recitations.map((item) => item.style ?? "unspecified"))]
      .sort()
      .map((style) => [style, v4Recitations.filter((item) => (item.style ?? "unspecified") === style).length]),
  );
  const riwayahCounts = Object.fromEntries(
    [...new Set(v4Recitations.flatMap((item) => item.riwayahs))]
      .sort()
      .map((riwayah) => [riwayah, v4Recitations.filter((item) => item.riwayahs.includes(riwayah)).length]),
  );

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
      v3Full114Moshafs: v3Moshafs.filter((item) => item.surahs.length === 114).length,
      v4Reciters: v4Reciters.length,
      v4Recitations: v4Recitations.length,
      v4CompleteRecitations: v4Recitations.filter((item) => item.complete === true).length,
      v4IncompleteRecitations: v4Recitations.filter((item) => item.complete === false).length,
      v4UnknownCompletenessRecitations: v4Recitations.filter((item) => item.complete === null).length,
      exactIdentityMatches: identityMatches.filter((item) => item.matchStatus === "exact-arabic-name").length,
      ambiguousIdentityMatches: identityMatches.filter((item) => item.matchStatus === "ambiguous").length,
      unmatchedV4Reciters: identityMatches.filter((item) => item.matchStatus === "unmatched").length,
      unmatchedV3Reciters: reverseIdentityMatches.filter((item) => item.matchStatus === "unmatched").length,
      ambiguousV3Reciters: reverseIdentityMatches.filter((item) => item.matchStatus === "ambiguous").length,
      matchedReciterCatalogues: reciterCatalogues.length,
      v4Styles: styleCounts,
      v4Riwayahs: riwayahCounts,
    },
    identityMatches,
    reverseIdentityMatches,
    reciterCatalogues,
    unmatchedV4ReciterCatalogues,
    unmatchedV3ReciterCatalogues,
    limitations: [
      "A matching name is a candidate identity link, not proof that two recordings are the same recitation.",
      "v3 moshafs and v4 recitations are shown side by side; no cross-version surah difference is calculated.",
      "Unmatched identities and their own catalogue rows are retained for manual review.",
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
