import {
  fetchAllV4Recitations,
  fetchV4AllSurahFiles,
  type V4AudioVariant,
} from "../src/lib/mp3quran-v4";

const SAMPLE_RECITATION_CODE = "mahmoud-husary/r1";

async function main() {
  const recitations = await fetchAllV4Recitations();
  const recitation = recitations.find((item) => item.code === SAMPLE_RECITATION_CODE);
  if (!recitation) {
    throw new Error(`The documented sample recitation was not found: ${SAMPLE_RECITATION_CODE}`);
  }

  // One live bulk request verifies the documented all=true response contract
  // before any wider per-recitation audit is attempted.
  const rows = await fetchV4AllSurahFiles(recitation.code, recitation.surahs);
  const variants: V4AudioVariant[] = ["original", "mp3_64", "opus_48"];
  const fileCounts = Object.fromEntries(variants.map((variant) => [
    variant,
    rows.filter((row) => row.files[variant] !== undefined).length,
  ]));

  console.log(JSON.stringify({
    generatedAt: new Date().toISOString(),
    endpoint: `GET /v4/recitations/${recitation.code}/surahs?all=true`,
    recitationCode: recitation.code,
    riwayahs: recitation.riwayahs,
    style: recitation.style,
    catalogueCoverageCount: recitation.surahs.length,
    manifestSurahCount: rows.length,
    coverageMatches: rows.length === recitation.surahs.length,
    filesWithVerifiedBytesAndSha256ByTier: fileCounts,
    note: "One metadata-only bulk request; no audio bytes were downloaded. This verifies API metadata shape and integrity fields, not recording rights or audio quality.",
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    error: error instanceof Error ? error.message : "Unknown v4 bulk manifest audit error",
    endpoint: "MP3Quran API v4 all=true surah metadata",
  }));
  process.exitCode = 1;
});
