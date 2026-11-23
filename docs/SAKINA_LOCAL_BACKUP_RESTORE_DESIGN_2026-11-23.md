# Local data backup and restore — inventory and safety design
Updated: 2026-11-23

## Scope

This document records the actual device-local data stores found in the
`sakina-security-audit` branch before implementing backup and restore.
Personal recordings remain on the user's device. Backup is a user-initiated
download; no recording or personal data is uploaded to a server.

## Confirmed stores

| Data | Storage | Exact key / database | Current validation |
|---|---|---|---|
| Last reading position and Quran bookmarks | localStorage | `sakina.quran.reading.v1` | `readingSchema` and `positionSchema` in `src/lib/quran-storage.ts`; positions also need validation against the verified Quran dataset |
| App preferences, calculation method, madhab, optional location, font sizes, senior mode and onboarding state | localStorage | `sakina.settings.v1` | `settingsSchema` in `src/lib/settings.ts` |
| Memorization review list and notes | localStorage | `sakina.memorization.review.v1` | `reviewListSchema` / `reviewItemSchema` in `src/lib/memorization.ts` |
| Khatma plan and completed days | localStorage | `sakina.khatma.v1` | `khatmaSchema` in `src/lib/worship.ts` |
| Tasbih counters | localStorage | `sakina.tasbih.v1` | `tasbihSchema` in `src/lib/worship.ts` |
| Current day's morning/evening adhkar progress | localStorage | `sakina.adhkar.progress.v1` | Validated against the current date and known adhkar IDs in `src/lib/adhkar.ts`; historical days are not retained by the current implementation |
| Recording metadata | IndexedDB | Database `sakina.memorization.v1`, object store `meta` | `recordingMetaSchema` in `src/lib/memorization.ts` |
| Recording audio bytes | IndexedDB | Database `sakina.memorization.v1`, object store `audio`, keyed by recording ID | Blob-like value; each audio item must be non-empty and match one metadata ID |

## Explicit exclusions

- Quran text and static reference data: bundled application assets, not user data.
- Remote audio streams and cached browser/network resources: not owned personal data.
- Browser storage-persistence permission: browser-managed state, not portable backup content.
- Browser permissions, microphone permission, compass permission, and device location permission: not exportable. A saved location inside app settings is user data and is included in settings.
- Supabase credentials, environment variables, authentication tokens, and any server secrets: never included.
- No cloud sync or account upload is introduced by backup.

## Confirmed implementation issue fixed in this update

The initial effect in `src/components/MemorizationStudio.tsx` previously loaded
recording metadata only in the `navigator === undefined` branch. In a normal
browser, `navigator` exists, so the local recording library could remain empty
until another action refreshed it. The effect now loads IndexedDB recordings
independently of the optional Storage Persistence API check.

## Backup format requirements

The first export format should be explicitly versioned and identify the app:
- `format`: stable product identifier, e.g. `sakina-local-backup`
- `version`: integer schema version (initially 1)
- `createdAt`: ISO timestamp
- `localData`: only the seven allowlisted app-owned localStorage keys above,
  represented as validated structured values rather than arbitrary storage dumps
- `recordings`: metadata plus audio payload for each recording, linked by the
  same unique ID; preserve MIME type and creation metadata

The exporter must fail visibly rather than silently omit a recording whose
metadata or audio is missing/corrupt. It must detect orphan audio and orphan
metadata where feasible. It must not include unrelated localStorage keys.
Because audio is already compressed and base64 adds overhead, the implementation
must check the total payload size and handle memory limits before offering a
single-file export. Do not claim a backup is complete if a recording was skipped.

## Restore safety requirements

1. Read and parse the selected file without changing current data.
2. Reject unknown format IDs, unsupported future versions, malformed JSON,
   invalid schemas, duplicate recording IDs, empty audio, invalid MIME metadata,
   invalid Quran positions against the verified Quran dataset, impossible
   Khatma dates/indices, and invalid adhkar IDs/counts.
3. Show a preview: timestamp, counts of each local-data category, recording
   count and total audio size, plus any warnings.
4. Do not overwrite or merge anything until the user explicitly confirms.
5. Preserve existing data before applying an import. Never clear the user's
   current data as an implicit side effect of selecting a file.
6. Write the two IndexedDB object stores in one read-write transaction so the
   recording metadata/audio pair commits together.
7. localStorage and IndexedDB do not share a transaction. A restore spanning
   both stores therefore cannot honestly be described as globally atomic.
   Before implementation, choose and test a recovery journal / rollback strategy
   for partial failures and page interruption. If reliable recovery cannot be
   guaranteed, limit the first restore release to a safe non-destructive mode
   and clearly state its limits.
8. Duplicate-ID policy must be explicit. Never silently replace an existing
   recording. A restore must either ask before replacement or assign a new ID
   and update all references consistently.
9. Keep all processing client-side. No network request may carry backup contents.

## Implementation sequence

- Phase A: inventory and fix the recording-library initialization issue.
- Phase B: implement and test complete export, including audio integrity and
  size handling; export must be downloaded directly by the browser.
- Phase C: implement preview-only import parsing and schema validation.
- Phase D: implement restore only after a tested partial-failure recovery
  strategy is in place, with explicit user confirmation and clear reporting.

No publishing, merge to `main`, or live-site changes are part of these phases.
