# Phase 2 — Functional Quran reader
- [x] Verify official text, metadata, licensing and checksums.
- [x] Implement searchable surah index and accessible RTL reader.
- [x] Implement verse navigation, sizing, copy/share, bookmarks and saved position.
- [x] Add validated on-device storage and explicit loading/error/offline states.
- [x] Test datasets, actions, reload persistence and desktop/mobile rendering.
- [x] Document source, architecture, delivered features and remaining limitations.

# Phase 3 — Memorization and recitation recording
- [x] Surah/verse range selection with validation against the verified dataset and text preview.
- [x] Real MediaRecorder microphone capture with permission-denied guidance and real elapsed timer.
- [x] IndexedDB storage (metadata + audio), rename, delete, playback, reload persistence, quota handling.
- [x] Recording library with surah filter and deep links into the Quran reader (?surah=&ayah=).
- [x] Memorization test mode: hide text, record, reveal verified text, notes, review list persistence.
- [x] Unit tests (ranges, metadata, IndexedDB round-trip, review list) and browser test with fake microphone.