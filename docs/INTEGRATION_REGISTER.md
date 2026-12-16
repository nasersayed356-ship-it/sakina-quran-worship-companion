# SAKINA integration register

Baseline reviewed: `feature/adhan-muezzin-download-library` at
`8d45228919def4485ee9df28bea6ff86f7f3aeab` (2026-12-16).

This register prevents independent draft work from being lost or combined by
blindly merging branches with different bases. It is a review checklist, not a
claim that the listed features are released.

## Integrated into the current continuation branch

| Source work | Current branch result |
|---|---|
| PR #19 — keep Back inside SAKINA | Ported the guarded in-app Back action: use internal history when available, otherwise return to the SAKINA home route. Added helper and regression tests. |
| PR #20 — whole-surah repeat | Ported the accessible repeat toggle to the current persistent player and bound it to the audio element's native loop behavior. The seven additional names from that older branch were not copied: the current branch already uses the live MP3Quran v3 moshaf catalogue and a separate v4 metadata preview, so the old hard-coded list is not an equivalent data-model change. |
| PR #1 — teaching mushaf catalogue | The live MP3Quran v3 catalogue already exposes Minshawi's teaching mushaf as a separate recording with 114-surah coverage; added a regression fixture for its exact server and coverage. Added a link-only Islamweb catalogue entry for Husary's 114 teaching-mushaf materials because that source is not part of the MP3Quran v3 feed. No audio is rehosted and no download rights are implied. |
| PR #2 — radio heritage and Islamic library | Ported the Egyptian Quran Radio heritage index and Islamic library index as source-link portals. Added both routes to navigation, generated route types, and routing tests. They link to original sources; they do not host or redistribute audio/books, and the catalogues remain partial. |
| PR #21 — Quran study notes and hide/reveal | Ported verse-linked notes, a notes library, and in-session hide/reveal memorization controls. Hardened note-key/verse validation and corrupt-storage handling; included the notes key in encrypted backup and added export-validation tests. Hidden-verse selection is session-only and is not claimed as persistent. |
| PR #24 — daily adhkar and post-prayer completion | Ported the authenticated 99+1 post-prayer sequence from Sahih Muslim 597a and an explicitly partial morning/evening starter set. Replaced the draft's many date-specific storage keys with one validated history key included in encrypted backup. Arabic texts/counts are source-linked; this is not the complete Hisn al-Muslim collection. |
| Backup inventory correction | Documented waking-adhkar, Quran study-note, and daily-adhkar progress plus the intentional exclusion of authentication/session credentials. |
| Architecture status correction | Updated the data-storage, encrypted-backup, PWA, computer/Android, and adhkar status descriptions to match the current implementation boundaries. |

## Reviewed work that must not be blindly copied

| Source work | Review result / remaining action |
|---|---|
| PR #13 — service-worker update lifecycle | Current branch already has a more developed update prompt, user-approved activation, retained old asset generations, and corresponding tests. Compare behavior before considering any individual patch; do not replace the current lifecycle wholesale. |
| PR #14 — audio and recording lifecycle tests | Current branch already contains generation guards and microphone/object-URL cleanup in key components. The PR changes overlapping player and recording files; compare each regression test and IndexedDB change before porting. |
| PR #21 — Quran study notes and hide/reveal | Integrated with hardened storage and backup behavior; see the integrated-work table. Remaining: UI/device validation. |
| PR #22 — library/heritage route tests | Recheck against the current route tree and existing tests. Do not copy old route-tree assumptions from its older base. |
| PR #23 — separate recitation model | Current branch already models each MP3Quran v3 moshaf separately and includes an isolated v4 metadata parser. Review the remaining multi-recording/riwayah requirements against these models; do not replace the current catalogue with an older branch wholesale. |
| PR #24 — morning/evening adhkar | Initial verified subset and post-prayer 99+1 sequence integrated with one backup-covered progress store; not the complete Hisn al-Muslim. Further adhkar require individual text/count/source review. |
| PR #27 — offline app-shell foundation | Current branch uses a different, more conservative offline fallback: a standalone explanation page, not a cached application shell. Compare deployment path and worker scope before taking any code; full offline SAKINA remains unverified. |
| PR #28 — smart recitation requirements | Documentation-only proposal. Review as a product/technical specification before implementation. |
| PR #29 — recorder resource cleanup | Current branch already has microphone stop and object-URL cleanup paths. Compare its edge cases and tests with the current implementation; avoid overwriting newer code. |
| PR #30 — on-device Tilawa integration | Not integrated. This is a major dependency/model-download feature requiring privacy, licensing, bundle-size, browser compatibility, and real-device review. Do not describe it as production-ready. |
| PR #31 — validate Tilawa word positions | Its strict 1-based word-index validation is useful only with the Tilawa feature. Review and port together with the feature, not in isolation. |
| PR #32 — clear stale Tilawa position | Closed draft follow-up to PR #31. Its confidence-loss behavior must accompany any future Tilawa integration so stale positions are never presented as current. |

## Release gates still open

- Complete the app-wide inventory of localStorage, IndexedDB, and other persisted user data; ensure every supported user-progress store is backed up or explicitly documented as excluded.
- Validate the PWA on real desktop Chromium and physical Android Chrome: install, update, cold start, offline fallback, return online, and storage persistence.
- Complete restore-flow and UI/device validation for Quran study notes and daily adhkar; their progress stores are now included in backup export validation.
- Review the full recitation catalogue and the audio-source/rights boundaries; do not claim every file was played or every download is licensed.
- Review any smart-recitation model and its exact dependencies, source licenses, offline asset behavior, and position-confidence safeguards before enabling it.
- Run CI against the exact final commit. CI success does not establish a deployed site or real-device verification.

## Change-control boundary

This register does not authorize merging pull requests, changing the default branch,
publishing a deployment, changing production configuration, or creating another
repository. Those actions remain separate approval gates.
