# SAKINA integration register

Baseline reviewed: `feature/adhan-muezzin-download-library` continuation branch; latest CI status is recorded against the exact commit in PR #15.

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

## Earlier work already covered by the continuation base

| Source work | Current branch coverage |
|---|---|
| PR #3 — CI workflow | The continuation branch already runs type-checking, automated tests, ESLint, production build, and Cloudflare runtime-config review through GitHub Actions. |
| PR #4 — emerald/gold/ivory identity | This is the current PR #15 base design system; the palette and RTL styling are already present. Its older service-worker implementation was superseded by the current safer lifecycle. |
| PR #5 — safe Back navigation | Ported through PR #19; browser-history regression coverage from PR #26 is also added. |
| PR #6 — project guidance | Current README and architecture documentation already describe GitHub as source of truth, responsive desktop web, Android PWA, and the no-native-APK boundary. |
| PR #7 — baseline response headers | Integrated through PR #12's helper pattern, retaining the stricter `X-Frame-Options: DENY`, and adding reviewed device Permissions-Policy plus HTTPS-only HSTS. CSP remains deferred. |
| PR #8 — Android readiness | The current architecture document records that desktop web and Android PWA are the supported web paths; native Android packaging is not present or verified. |
| PR #9 — Qiyam night interval | Added a regression test proving Maghrib-to-next-Fajr midpoint and last-third calculations. |
| PR #10 — deep-link reading position | Current Quran reader already handles changing URL focus and preserves bookmarks; its storage parser is stricter than the PR's proposed boolean validator. Added dedicated focus/storage regression tests. |
| PR #11 — settings persistence feedback | Current settings provider distinguishes readable and writable storage and refuses to overwrite unreadable/corrupt state; the older PR implementation is not copied over it. |
| PR #13 — safe service-worker update lifecycle | Current branch already has a waiting-update prompt, user-approved activation, retained asset generations, listener cleanup, and corresponding tests. |
| PR #22 — library/heritage route tests | Integrated against the current route tree; the conditional sermon-collection rendering fix is included. |

## Reviewed work that must not be blindly copied

| Source work | Review result / remaining action |
|---|---|
| PR #13 — service-worker update lifecycle | Current branch already has a more developed update prompt, user-approved activation, retained old asset generations, and corresponding tests. Compare behavior before considering any individual patch; do not replace the current lifecycle wholesale. |
| PR #14 — audio and recording lifecycle tests | Current branch already contains generation guards and microphone/object-URL cleanup in key components. The PR changes overlapping player and recording files; compare each regression test and IndexedDB change before porting. |
| PR #23 — separate recitation model | Current branch already models each MP3Quran v3 moshaf separately and includes an isolated v4 metadata parser. Review the remaining multi-recording/riwayah requirements against these models; do not replace the current catalogue with an older branch wholesale. |
| PR #27 — offline app-shell foundation | Current branch uses a different, more conservative offline fallback: a standalone explanation page, not a cached application shell. Compare deployment path and worker scope before taking any code; full offline SAKINA remains unverified. |
| PR #28 — smart recitation feasibility and requirements | Research/specification documents are preserved in `docs/SMART_QURAN_RECITATION_*.md`; the hosting assumptions were corrected to the current Cloudflare Workers-compatible build configuration. This is documentation only, not an approved implementation. |
| PR #14 — recorder/player lifecycle and crash-recoverable drafts | Do not port its IndexedDB v2 draft/chunk stores yet: current backup exports only completed recordings. Enabling drafts before adding validated encrypted backup/restore would create an unprotected persistent user-data class. Current branch already has recorder unmount cleanup, microphone stop, URL cleanup, stale async-read guards, and audio playback guards. |
| PR #25 — old static recitation catalogue expectations | Not ported: the current source of truth is the dynamic MP3Quran v3 moshaf catalogue; the static ID list would regress the data model. |
| PR #27 — offline app-shell foundation | Not ported: current worker intentionally provides a conservative offline explanation page and bounded asset caching. The draft assumes static hosting and a different worker scope; full offline app-shell parity remains unverified. |
| PR #29 — recorder resource cleanup | Current branch already stops active MediaRecorder streams on unmount, revokes object URLs, and guards stale IndexedDB reads. Its narrower patch would duplicate or weaken existing cleanup. |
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
