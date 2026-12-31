# SAKINA — Nastabiq-inspired feature adoption

**Status:** Approved product scope; implementation is not yet complete.
**Source inspiration:** User-provided description and links for the Nastabiq app. This document records SAKINA requirements; it does not claim that Nastabiq's advertised feature count or every advertised capability has been independently verified.

## Product decision

Adopt useful ideas without copying the other app's identity, code, text, recordings, or unverified claims. Preserve SAKINA's Arabic-first RTL experience, emerald/gold/ivory visual identity, verified Quran dataset, existing routes and stored user data. Do not add duplicate screens when an existing SAKINA feature already covers the need.

## Existing SAKINA foundations to reuse

- Verified bundled Quran reader, saved reading position, bookmarks and favorites.
- Individual Khatma plan and progress.
- Memorization studio, on-device recordings and review list.
- Prayer times, Qibla, Qiyam and tasbih.
- Recitation catalog/player and Islamic library.
- Daily companion dashboard.

## Accepted additions and enhancements

### P0 — Daily return-to-Quran experience

**Implementation update (2026-12-31):** The daily page goal, explicit user-confirmed page count, undo, and validated local persistence with a bounded 365-day history are implemented on `feature/nastabiq-inspired-companion`. ESLint, Vitest and application build passed in GitHub Actions. Device-level verification, user-controlled reminders, and final acceptance review remain pending.
- Extend «وردي الذي لا أنساه» using the existing Quran reading-position and Khatma stores.
- Provide a configurable daily page/ayah goal, actual reading progress, streak/history only when supported by persisted events, and a gentle user-controlled reminder.
- Resume at the last verified surah/ayah and show today's Khatma portion.
- Never count opening a page as reading completion; count only an explicit user confirmation or recorded reading interaction. Do not fabricate statistics.

### P0 — Verified adhkar and ruqyah
- Build morning/evening and selected occasion adhkar from a reviewed, licensed source (initial candidate: Hisn al-Muslim, subject to source and reuse terms).
- Store exact Arabic text, source/reference, repetition count and source edition metadata. No AI-generated religious text.
- Add search, favorites and a simple counter, reusing the existing tasbih infrastructure.
- Add ruqyah content only after its text, references and permitted audio sources are reviewed.
- Keep the current page clearly marked partial until the verified dataset is integrated and tested.

### P1 — Family and group Khatma
- Add an optional family/group Khatma with invitation links or codes, participant assignments, progress and completion status.
- Build on the existing individual Khatma model; avoid duplicate Quran progress stores.
- Requires authenticated accounts, secure per-group authorization, backend persistence, invitation expiry/revocation, abuse protection and conflict-safe offline behavior.
- No public leaderboard, public reading activity or sharing of a participant's progress without clear opt-in.
- Do not present a local-only mockup as a functioning multi-person group.

### P1 — Children and family learning space
- Add an optional child-friendly area with age-appropriate Quran listening/repeat practice, wudu learning and simple learning activities.
- No ads, external links, public chat, tracking or collection of unnecessary child data.
- Require guardian-controlled settings and a clear exit to the main SAKINA interface.
- Use verified Quran text/audio and reviewed educational material; no unverified religious instruction.

### P1 — Offline and install experience
- Retain the existing verified bundled Quran and local-first reading/memorization behavior.
- Extend offline support only to assets and content whose licenses permit local storage.
- Do not cache user data, API responses, audio streams or book files in the service worker by default.
- Add explicit download/availability state only where real licensed downloads are implemented; no decorative offline buttons.
- Verify install, update, cold offline launch, storage recovery and responsive behavior on Android and desktop browsers.

### P2 — Prayer, Ramadan and household worship
- Improve prayer reminders only after browser/Android notification support and permission behavior are tested on target devices.
- Add Ramadan calendar/imsakiyah and iftar countdown as a seasonal module using a documented calculation/source and the user's selected location/settings. Do not show stale or invented times.
- Add optional household worship planning without public exposure of private worship data.

## Non-negotiable acceptance criteria

1. Preserve all existing SAKINA features, Quran text, user data, navigation and approved visual identity.
2. Arabic-first RTL, accessible controls, senior-mode compatibility and responsive desktop/Android web experience.
3. No ads or third-party tracking in SAKINA.
4. No generated Quran text, fabricated hadith/adhkar, unsupported attribution or unverified religious claims.
5. No audio/book redistribution or offline download before rights are checked per source and item.
6. No false completion metrics, fake controls or claims of working notifications/offline/group sync before tests prove them.
7. Personal recordings remain on-device unless a separate explicit, informed upload consent is implemented.
8. Family/group features require account isolation, authorization tests and explicit sharing controls.
9. Run unit tests, lint, production build and browser tests for every implemented stage; report physical-device tests separately.
10. Keep work on this feature branch for review. Do not merge to main, change production settings or publish without the user's explicit approval.

## Implementation sequence

1. Audit the current Khatma, Quran reading state and Daily Companion; implement daily goal/progress with migration-safe storage and tests.
2. Verify and integrate an adhkar dataset and references; implement search/favorites/counter and content-integrity tests.
3. Design and implement backend/account model for group Khatma; security and multi-user tests before UI claims.
4. Build child/family learning area after content, privacy and guardian controls are reviewed.
5. Complete offline/install/notification and Ramadan work with real target-device verification.

## Status reporting

For each stage, report files changed, behavior implemented, test commands/results, known limitations and what remains. A documentation entry or draft pull request is not evidence that the feature is implemented.
