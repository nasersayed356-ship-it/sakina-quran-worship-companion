# Recitation catalogue audit

**Audit date:** 2026-12-08  
**Scope:** Current MP3Quran v3 catalogue parser and reciter-detail route on `feature/adhan-muezzin-download-library`.

## Verified current behavior

- `src/lib/recitations.ts` requests the Arabic MP3Quran v3 reciter catalogue.
- The parser flattens each reciter's `moshaf` entries into separate selectable catalogue rows.
- The row identity is the provider's `moshaf.id`, not the parent reciter ID. The parent reciter ID is retained separately.
- The displayed reciter name and moshaf name are retained separately, so a single performer can expose multiple named moshaf/rewayah entries.
- The parser uses `surah_list` as the actual availability list; `surah_total` is retained as declared metadata and is not trusted to invent missing surahs.
- Audio URLs are constructed only for listed surahs and only after validating HTTPS and the `mp3quran.net` host boundary.
- The reciter-detail route resolves the selected moshaf row and leaves the current streaming player path unchanged.

## Important duplicate-handling distinction

The current parser discards a repeated `moshaf.id`, relying on the provider's documented uniqueness for that identifier. It does **not** deduplicate by reciter name, moshaf title, surah number, or audio title. Distinct moshaf IDs belonging to the same performer remain separate entries, including differently named riwayah/recitation collections.

A future richer recording catalogue must use a stable recording identity that includes the provider's recitation/moshaf code, surah, and exact file variant. It must not collapse two recordings merely because performer and surah match. This is especially important for repeated recordings, different riwayat, murattal/mujawwad versions, and teaching-mushaf material.

## What this audit does not establish

- It does not establish that every current catalogue item is a complete 114-surah mushaf.
- It does not verify the audio waveform, reciter attribution beyond provider metadata, recording quality, or absence of edits.
- It does not establish redistribution or offline-download rights.
- It does not implement an offline downloader or migrate playback to MP3Quran v4.
- It does not claim that the current v3 catalogue exposes a stable v4-style recitation code, per-file byte size, or SHA-256 digest.

## Safe next implementation boundary

Keep the current v3 stream path stable. Introduce a separate, typed v4 metadata adapter only after validating representative live API responses and CDN behavior. Keep provider identity, recitation code, surah, and file variant distinct. Do not enable file downloads until rights, CORS/range behavior, content type, byte length/hash verification, cancellation, quota failures, and real Android/desktop browser behavior have all been verified.
