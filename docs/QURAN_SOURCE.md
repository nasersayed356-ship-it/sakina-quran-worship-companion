# SAKINA Phase 2 — source verification and implementation

## Official source (verified 2026-10-23)
- Text: Tanzil Project, Uthmani version 1.1 (release February 2021), UTF-8 XML.
- Download documentation: https://tanzil.net/download/
- Exact text download: https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=xml&marks=true&sajdah=true&tatweel=true&agree=true
- Metadata: https://tanzil.net/res/text/metadata/quran-data.xml
- Metadata documentation: https://tanzil.net/docs/Quran_Metadata
- License: https://tanzil.net/docs/Text_License
- Text license: Creative Commons Attribution 3.0, with Tanzil's explicit conditions: verbatim text only, attribution and Tanzil link, complete copyright notice in copies/derived files. Original notice is preserved in XML, LICENSE.txt and JSON.
- Metadata declares `(C) 2008-2009 Tanzil.info`, `license="cc-by"`; no version specified. Do not describe its license as definitively CC-BY 3.0.
- Tanzil describes its text as specialist-produced, verified and continuously monitored. Our integrity tests establish fidelity to the official download, not an independent religious certification.

## Pinned SHA256
| Original file | SHA256 |
|---|---|
| quran-uthmani.xml | 8c5aeae20363a98f6963720d29fce040ca8b56a8e75f8b564c257fce7f6d0417 |
| quran-data.xml | 8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a |

The text notice uses the download year 2026; a future download may have a different byte hash even if verses are unchanged. Updates require renewed source review, transformation and integrity tests; never silently replace the pinned dataset.

## Data handling
Original XML files are retained under `src/data/quran`. JSON is a mechanical XML attribute extraction, with no text normalization. XML entity decoding preserves the attribute's actual Unicode string. Every verse and supplied opening-basmala attribute is compared to original XML in tests. Surah names, counts, transliteration and revelation classification come from metadata, not generated content.

There are 114 surahs and 6236 numbered verses. Al-Fatiha's basmala is verse 1:1; surah 9 has no opening basmala. Other surahs have an unnumbered opening from the source's first-verse `bismillah` attribute. Surahs 95 and 97 have distinct supplied combining marks; these are preserved. Copying a verse copies its source text plus a separate surah/verse reference, not the unnumbered opening or decorative verse marker. Search normalization applies to index matching only.

## Changes and features
- `src/routes/quran.tsx`: existing /quran placeholder replaced; Query loader, pending/error/retry states, attribution and connectivity limitations.
- `src/components/QuranReader.tsx`: searchable 114-surah index, metadata, reader, verse navigation/jump, existing Quran font setting, individual/range selection, single/multiple copy with references, native share when available, bookmarks panel and restored last position.
- `src/lib/quran.ts`: data validation, index search, navigation, reference formatting and clipboard operation.
- `src/lib/quran-storage.ts`: separately versioned validated device-local bookmarks/position; errors never trigger false success.
- `src/data/quran/*`: official XML, derived JSON and complete notices.
- `src/test/quran.test.ts`: source hashes, all 6236 verse strings/identifiers, metadata and basmala fidelity; several counts/ranges; copy and failure semantics; navigation; bookmark/position storage.
- `src/lib/nav.ts`: only Quran feature status changed; other sections retain their prior status.
- `AGENTS.md`, `docs/ARCHITECTURE.md`, `roadmap.md`: architecture and delivery tracking.
- All existing content routes: completed leaf social metadata without changing paths or unfinished feature status; shared Slider forwards its accessible label to the thumb.

## Verification completed
All 38 tests pass (21 Quran/source/action tests, 4 existing settings tests, 13 existing routing tests). Preview build reports `build OK`.

Actual Chromium checks at 1280×1800 and 390×844 verified the index, no-result state, source-identical rendered verses for surahs 1, 2, 9, 18, 112 and 114, real clipboard output for one verse and 2:255–257, bookmark add/remove across reload, last-position reload, previous/next navigation, font size reload, and loaded-page offline reading. Mobile checks include maximum Quran and UI font settings and confirm no horizontal overflow. Screenshots were inspected. No page runtime errors occurred in the central flow.

Additional browser checks injected denied clipboard writes and storage quota failure: both show errors without success. A supported-share adapter received exact non-contiguous verses 1:1 and 1:3; AbortError cancellation produced no success/error message. This tests app share behavior, not a real OS share sheet or delivery to another person. Loading and dataset-error/retry views are implemented; browser checks did not force a broken deployed data chunk.

## Persistence and offline limits
Settings retain `sakina.settings.v1`. Reader position/bookmarks use `sakina.quran.reading.v1`, on-device only, no account or upload. Restored coordinates are also checked against actual surah length. Reading position is updated by opening a surah, verse jump, previous/next, bookmarked-verse navigation or the verse-position button; passive scrolling does not advance it.

No external Quran API, key, Cloud configuration or new package is needed. Clipboard requires a secure context and browser permission. Native sharing requires browser/OS support; cancellation is not reported as success. Full native share-sheet completion cannot be automated in headless Chromium.

Text is bundled and remains available while the loaded page is open offline. No service worker was added; cold offline boot/reload is not guaranteed. Existing web fonts are remotely loaded and may fall back when offline. Full offline installability, translations, audio, juz/page navigation, cross-device sync and Android packaging are not delivered in this phase. Other unfinished sections remain unfinished; no APK/AAB exists.