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

# Arabic interface and verified recitations
- [x] Audit all Arabic pages, exceptional states and mobile RTL.
- [x] Verify official streaming terms and actual recording samples for all ten requested reciters.
- [x] Implement library, reciter detail, persistent shared player and Quran listening.
- [x] Expose existing saved verses in Favorites without changing storage.
- [x] Run 52 regression tests and real-audio desktop/mobile checks, document limitations in docs/AUDIO_SOURCE.md.
# Phase 4 — Remaining services
- [x] 8 more verified reciters (Tablawi, Banna, Naina, Ajmi, S. Ghamdi, Qatami, Y. Dosari, Hazza 91 surahs).
- [x] Prayer times, Qiyam night thirds, Qibla bearing + compass, Khatma plan, tasbih counters.
- [ ] Morning/evening adhkar — blocked: needs a verified, licensed adhkar dataset.
- [ ] Shoeisha / Rizaiqi audio — blocked: not in the verified catalog.
- [ ] King Fahd Complex text — blocked: needs its terms of use confirmed.

# Phase 5 — Stabilization and personal features (user-ordered)
- [x] 1. Review app run and find bugs (59 tests pass; 13 pages load on phone size with no errors or overflow).
- [x] 2. Unify docs and per-feature status (ARCHITECTURE.md storage table, stale Settings note).
- [x] 3. Fix found bugs without removing features.
- [x] 4. «رفيقي اليومي في سكينة» on Home: next prayer, today's khatma portion, resume reading, next review item.
- [ ] 5. «مساحتي في سكينة» — user chose account + sync (needs Lovable Cloud); next turn.
- [ ] 6. Verified adhkar — blocked: needs a licensed adhkar dataset.
- [ ] 7. Improve memorization and review.
- [ ] 8. Offline support and backup.
- [ ] 9. Android build after stabilization.
