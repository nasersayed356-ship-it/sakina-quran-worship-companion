# SAKINA — AI agent operating rules

These instructions apply to every AI coding agent, assistant, reviewer, and automation working in this repository. Read `docs/AI_TOOLING_AND_CI.md` as the companion guide for tool responsibilities, CI prerequisites, and mandatory verification gates.

## Source of truth and change safety
- This repository is the sole active source of truth for SAKINA development. Preserve its existing project identity, history, data, features, and architecture; never create a duplicate project or repository.
- Work on the explicitly assigned feature branch. The current working branch for this task is `feature/adhan-muezzin-download-library`. Never write to `main`, merge, publish, deploy, roll back, force-push, or rewrite published history without explicit user approval.
- Fetch the latest file content and blob SHA before each GitHub file update. Make sequential writes to the same file and re-fetch after writing to verify the result.
- Make the smallest safe change that solves a demonstrated problem. Do not refactor unrelated code, remove existing features, alter user data, or change authentication, Supabase RLS, sync, secrets, hosting, or production configuration without a separate review and approval.
- Never claim a build, test, browser check, Android check, security scan, or deployment succeeded unless it was actually run and its result inspected. Clearly separate source review from runtime verification.
- Do not invent URLs, credentials, environment values, test results, or app capabilities. Never print secrets or service-role keys.

## Product and platform requirements
- SAKINA is Arabic-first and RTL. Keep `<html lang="ar" dir="rtl">` and use logical CSS/Tailwind properties (start/end, ms/me, ps/pe); avoid left/right assumptions.
- The computer experience is a browser-based website with installable PWA support. Android must have a suitable installable experience too. Do not replace the project with a Windows desktop app or an unrelated app builder.
- Preserve consistent features and user data across computer and Android wherever the platform permits. Do not claim native Android capabilities from a PWA without device verification.
- Keep the visual identity emerald green, gold, and ivory. Do not regress to obsolete palettes or introduce unrelated design systems.
- Favor reliability, accessibility, performance, and data integrity over adding features or increasing feature count.

## Religious and content integrity
- Quran text must come only from a verified, licensed dataset. Never generate, retype, paraphrase into the canonical text field, or silently alter Quran text.
- Preserve source XML, notices, and attribution. Derived Quran data must be mechanically generated and validated against its source.
- Do not publish a hadith, dua attribution, reciter attribution, religious ruling, or audio source unless its provenance and reliability are checked.
- Do not download, bundle, host, or redistribute recitations without confirming rights and permissions.

## Data, storage, and privacy
- Device-local preferences use the existing versioned, Zod-validated settings layer in `src/lib/settings.ts`; do not bypass it with ad-hoc storage writes.
- Reader position and bookmarks use their existing separate validated store. Preserve migration/version discipline and validate verse coordinates before restoring state.
- Binary personal recordings belong in IndexedDB through `src/lib/recordings-db.ts`; small review lists use their existing versioned localStorage flow. Personal recordings remain on-device unless the user explicitly consents to upload.
- Never log or transmit personal recordings, reading history, location, or account data unnecessarily.
- Keep server-only Supabase admin code and service-role credentials out of browser bundles. Preserve RLS and CSRF protections.

## Architecture and implementation
- Navigation and feature status are defined centrally in `src/lib/nav.ts`; do not create a competing navigation registry.
- Quran loading uses the existing lazy bundled-data route loader; do not add a runtime Quran API dependency.
- Unbuilt sections must remain honest placeholders without fake controls or simulated functionality.
- Public recitations use the verified catalogue and existing root-scoped audio provider. Preserve user-initiated playback and prevent unintended simultaneous audio.
- Favorites must reuse the existing Quran reading/bookmark state rather than duplicate it.
- Local object URLs must be created and revoked with correct lifecycle cleanup. MediaRecorder callbacks must be isolated by recorder identity to prevent stale events affecting a later recording.
- Prayer times, night thirds, and Qibla calculations remain on-device using the existing `adhan` implementation and saved settings location.

## Required workflow for every change
1. Inspect the existing implementation, related tests, architecture notes, and call sites before editing.
2. State the specific defect or requirement being addressed; avoid speculative changes.
3. Prefer a regression test that reproduces the failure. If a test is impractical, explain why and identify the remaining runtime verification.
4. Keep the diff narrow and preserve public interfaces and persisted data formats unless a reviewed migration is explicitly required.
5. Run the relevant tests, type checks, lint, and build when an execution environment is available. Report exact commands and outcomes; do not substitute source inspection for execution.
6. Review the final diff for security, accessibility, RTL, desktop/mobile behavior, and accidental feature/data removal.
7. Re-fetch changed files or inspect the final commit to verify what was actually saved.
8. Report changed files, commit references, checks actually run, checks not run, and remaining risks.

## Review priorities
- XSS/unsafe HTML, CSP and response headers, SSR request isolation, CSRF, secrets exposure, authorization/RLS, untrusted API data, dependency/supply-chain risk.
- IndexedDB transaction atomicity, quota/error paths, corrupt records, race conditions, unmount cleanup, object URL leaks, microphone lifecycle, and audio MIME correctness.
- PWA installability, service-worker cache correctness, offline behavior, navigation/back behavior, responsive layouts, keyboard/screen-reader accessibility, and Android browser/device differences.
- Quran text integrity, source/licensing notices, and verified religious/audio attribution.
