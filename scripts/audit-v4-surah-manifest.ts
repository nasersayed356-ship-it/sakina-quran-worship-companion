import {
  fetchAllV4Recitations,
  fetchV4AllSurahFiles,
  fetchV4SurahFiles,
  type V4AudioVariant,
} from "../src/lib/mp3quran-v4";

const SAMPLE_RECITATION_CODE = "mahmoud-husary/r1";

async function main() {
  const recitations = await fetchAllV4Recitations();
  const recitation = recitations.find((item) => item.code === SAMPLE_RECITATION_CODE);
  if (!recitation) {
    throw new Error(`The documented sample recitation was not found: ${SAMPLE_RECITATION_CODE}`);
  }

  const variants: V4AudioVariant[] = ["original", "mp3_64", "opus_48"];
  const sampleSurahs = [...new Set([
    recitation.surahs[0],
    recitation.surahs[Math.floor((recitation.surahs.length - 1) / 2)],
    recitation.surahs[recitation.surahs.length - 1],
  ].filter((surah): surah is number => Number.isInteger(surah)))];

  // The single-surah endpoint is audited independently so a nullable or
  // undocumented bulk-manifest shape cannot be mistaken for verified hashes.
  const singleSurahSamples: Array<{
    surah: number;
    status: "metadata_verified" | "unavailable";
    variants: string[];
    filesWithVerifiedBytesAndSha256: string[];
    reason?: string;
  }> = [];
  for (const surah of sampleSurahs) {
    try {
      const files = await fetchV4SurahFiles(recitation.code, surah);
      const verified = variants.filter((variant) => {
        const file = files[variant];
        return file !== undefined && file.bytes !== null && file.sha256 !== null;
      });
      singleSurahSamples.push({
        surah,
        status: verified.length > 0 ? "metadata_verified" : "unavailable",
        variants: variants.filter((variant) => files[variant] !== undefined),
        filesWithVerifiedBytesAndSha256: verified,
        ...(verified.length === 0 ? { reason: "No recognized file variant contained both a valid byte count and SHA-256 digest." } : {}),
      });
    } catch (error) {
      singleSurahSamples.push({
        surah,
        status: "unavailable",
        variants: [],
        filesWithVerifiedBytesAndSha256: [],
        reason: error instanceof Error ? error.message : "Unknown single-surah metadata validation error",
      });
    }
  }

  let bulkManifest:
    | { status: "verified"; surahCount: number; filesWithVerifiedBytesAndSha256ByTier: Record<string, number> }
    | { status: "unavailable"; reason: string };

  try {
    const rows = await fetchV4AllSurahFiles(recitation.code, recitation.surahs);
    bulkManifest = {
      status: "verified",
      surahCount: rows.length,
      filesWithVerifiedBytesAndSha256ByTier: Object.fromEntries(variants.map((variant) => [
        variant,
        rows.filter((row) => row.files[variant] !== undefined).length,
      ])),
    };
  } catch (error) {
    bulkManifest = {
      status: "unavailable",
      reason: error instanceof Error ? error.message : "Unknown bulk manifest validation error",
    };
  }

  console.log(JSON.stringify({
    generatedAt: new Date().toISOString(),
    recitationCode: recitation.code,
    riwayahs: recitation.riwayahs,
    style: recitation.style,
    catalogueCoverageCount: recitation.surahs.length,
    singleSurahEndpoint: {
      status: singleSurahSamples.length > 0 && singleSurahSamples.every((sample) => sample.status === "metadata_verified")
        ? "metadata_verified"
        : "unavailable_or_unrecognized_schema",
      sampleSurahs: singleSurahSamples,
      note: "Metadata-only samples from first, middle, and last available surahs. An HTTP 200 response alone is not counted as verified metadata; no audio bytes were downloaded.",
    },
    bulkManifest,
    conclusion: bulkManifest.status === "verified"
      ? "Bulk manifest passed strict coverage and integrity validation."
      : "Bulk manifest did not pass strict validation. Its values are not treated as verified; single-surah samples are reported separately.",
    limitations: [
      "This audit does not establish recording rights, attribution, audio quality, or permission to redistribute.",
      "No audio bytes were downloaded.",
      "Three single-surah samples do not establish full-catalogue integrity.",
    ],
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    error: error instanceof Error ? error.message : "Unknown v4 metadata audit error",
    endpoint: "MP3Quran API v4 metadata",
  }));
  process.exitCode = 1;
});
