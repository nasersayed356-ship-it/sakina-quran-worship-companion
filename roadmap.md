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
- [ ] 5. «مساحتي في سكينة» — Cloud, email and Google enabled; account UI and sync not implemented. Optional, editable, clearable display name only.
- [ ] 6. Verified adhkar — blocked: needs a licensed adhkar dataset.
- [ ] 7. Improve memorization and review.
- [ ] 8. Offline support and backup.
- [ ] 9. Android build after stabilization.

# Original-project continuation — 2026-11-01
- [x] Review current original project (3586c3b5-6952-47c3-a84b-952473c0de80): 60 tests passed; 12 public pages opened in desktop browser with RTL and no page errors. No physical-phone or fresh audio/recording flow test in this review.
- [x] Prepare staged execution plan, preserving all existing data and functions; no duplicate project or publication.
- [x] Initial plan approved and account/sync scope clarified; subsequent user instruction requires updated status report and plan before more implementation.
- [ ] Reconcile navigation/documented status, Favorites scope and storage-read error reporting; test DailyCompanion refresh before changing it.
- [ ] Execute remaining phases individually, with implementation/test/limitations report after each.
- [ ] Publish only after execution report and explicit user approval.

# Phase 5 — My space request (2026-11-02)
- [x] Prepare account database, owner permissions, conflict handling and backup plan; profile decision resolved: display name only. Present plan before implementation.
- [ ] Email/password, secure Google, password recovery, sign-out and account deletion; private per-user space.
- [ ] Sync reading, bookmarks, khatma progress, review and notes, tasbih, display settings; never sync precise location or audio automatically.
- [ ] Preserve local data; explicit first-login import, deduplication, conflict-safe offline queue and per-account isolation.
- [ ] Arabic RTL personal overview, sync status, export and privacy management.
- [ ] Test accounts, recovery, two-device restore, offline recovery, cross-account denial and local-data/audio preservation; report unverified flows.
- [ ] No publishing.

# Privacy clarification and report-first scope (2026-11-03)
- [x] Record optional, editable and clearable display name; no avatar, birth date, phone, address or unnecessary personal fields.
- [x] Read both comprehensive briefs (identical) and calculator brief; verify no calculator code or public application tables currently exist.
- [ ] Present updated state/database/permissions/backup plan; do not execute all stages directly.
- [ ] Continue only the next agreed implementation step after report/plan review; no publishing.
- [x] Review uploaded Islamic calculators brief and fold requirements into proposed stages; no calculator implementation.
- [ ] Execute comprehensive stages only after individual approval: preservation audit; Arabic/design; recitations; adhkar/ruqyah; worship; memorization; minbar/radio; personal space; calculators; offline/backup; Android.
- [ ] Calculators need documented zakat/faraid scope, price-source cost review, exact tests and specialist inheritance review before religious-validation claims.
- [x] Verified the two newest uploaded comprehensive briefs are byte-identical duplicates; no new instructions.
- [ ] Present the updated status report and plan to the user and wait for stage-by-stage approval.
- [x] Reviewed unified audio downloads brief (2026-11-04): user-initiated downloads, "تنزيلاتي" manager page, pause/resume honesty, offline playback from local files, per-source licensing, no auto-deletion, real tests.
- [ ] Downloads stage blocked on license verification per source (MP3Quran permits use/links; per-recording download rights need checking) and on new audio sections (ibtihalat, adhkar audio, ruqyah, minbar) that do not exist yet.
- [x] User reiterated (21:32): downloads must be real and tested, never a decorative button — recorded as a hard acceptance criterion.

# Stage 1 of approved plan (2026-11-04)
- [x] Daily companion dashboard: verse of the day from verified dataset, khatma progress bar; dhikr/dua tile honestly waits for a licensed source.
- [x] Senior mode (≥125% text, larger targets, simplified menu with "show all").
- [x] Optional, skippable welcome tour; no account required; can be reopened from Settings.
- [x] Simplified home: quick access + collapsible all-sections list. 64 tests pass; phone-size browser check done.
- [ ] Stage 2 waits for user approval. No publishing.

# Stage 1 final review (2026-11-05)
- [x] Verify welcome close, skip and reopen; numeric display, existing local-data persistence and senior RTL layouts.
- [x] Run all automated tests and browser checks; report physical-phone limitations.
- [ ] Close Stage 1 only after successful review; Stage 2 requires an independent decision. Preserve stable data/functions; no new features or publishing.

# New separate requests (2026-11-08; not Stage 1 scope)
- [ ] Quran library + Quran stories uploads (pending review of uploaded briefs).
- [ ] «نفحات سكينة» timed dhikr cards/reminders; verified adhkar/audio sources required; no fake sounds, buttons or downloads.
- [ ] Visual identity redesign: emerald/night-blue/gold/ivory/turquoise, unified Design System, icon and splash; presentation-only, preserving every function, data, source and route.
- [ ] «الأذان – نداء الصلاة» adhan library; verify real attributed recordings, rights, preview/selection/alert limits; no assumption recitation audio is adhan.
- [ ] Each request needs its own source/licensing verification, implementation report and explicit approval; no publish, rollback or new project.


# Nastabiq-inspired SAKINA enhancements — 2026-12-30

- [ ] P0: Extend «وردي الذي لا أنساه» with an explicit daily Quran goal, genuine reading progress/history and resume from the validated last position; reuse existing Quran/Khatma storage and do not fabricate reading statistics.
- [ ] P0: Integrate verified morning/evening and occasion adhkar from a reviewed, licensed source; preserve exact Arabic text, references, repetitions and edition metadata; add search/favorites and reuse tasbih.
- [ ] P1: Family/group Khatma with participant assignments and shared progress; blocked on secure accounts/backend, group authorization, invitations, privacy and multi-user conflict tests.
- [ ] P1: Child/family learning space with verified Quran repeat/listen, wudu learning and safe activities; guardian controls, no ads, public chat, external links or unnecessary child data.
- [ ] P1: Expand PWA offline/install coverage only for licensed content and static assets; do not cache user data, API responses, streams or books by default.
- [ ] P2: Prayer notifications and Ramadan/imsakiyah/iftar module only after calculation/source validation and real Android/desktop browser tests.
- [ ] Preserve Arabic RTL, senior mode, emerald/gold/ivory identity, all existing features and data; no ads, false metrics, unverified religious content or unlicensed downloads.
- [ ] Implement in stages with tests and a report for each stage. No merge to main or production publication without explicit user approval.
- [x] Record the accepted scope and technical/security/content acceptance criteria in docs/NASTABIQ_FEATURE_ADOPTION.md. This documentation commit does not mark app features as implemented.


# Verified implementation progress — 2026-12-31
- [x] Add a configurable daily page goal to «وردي الذي لا أنساه».
- [x] Add explicit user-confirmed page completion and undo; opening the Quran does not increment progress.
- [x] Persist daily progress locally with schema validation and bounded 365-day history.
- [x] Add unit tests for local date keys, malformed storage recovery, goal bounds, day separation, increment/decrement and page cap.
- [x] GitHub Actions ESLint, Vitest and production build passed for feature commit `1c1a77096fc7c6ea029ea0eaf90fa590d06ea8af`.
- [ ] Device-level Android and desktop browser interaction testing remains pending.
- [ ] User-controlled reminders and integration with the validated Quran position remain pending.
