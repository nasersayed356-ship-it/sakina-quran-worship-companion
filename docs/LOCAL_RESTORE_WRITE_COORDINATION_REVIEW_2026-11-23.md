# Local Restore vs. Normal Writes — Coordination Review
Date: 2026-11-23
Branch: sakina-security-audit
Reviewed HEAD: a446d6c9b6b929ea483181de7d1b924edd66a06f

## Decision

Do not enable or expose actual backup restoration yet. The rollback journal protects against interruption during a restore, but the current exclusive Web Lock is acquired only by journal preparation/recovery. Normal application writes do not participate in that lock. Therefore another tab, or even the same tab while asynchronous restore work is in progress, can write user data while restore is replacing it.

The current preview-only import remains the correct product behavior until a complete write-coordination design is implemented and tested.

## Allowlisted local data and normal write paths

| Data | Storage | Current writer |
|---|---|---|
| Quran reading position and bookmarks | localStorage `sakina.quran.reading.v1` | `saveReading` in `src/lib/quran-storage.ts`; called from QuranReader and FavoriteVerses |
| Settings | localStorage `sakina.settings.v1` | `saveSettings` in `src/lib/settings.ts`; automatically called by SettingsProvider effect in `src/hooks/use-settings.tsx` |
| Memorization review list and notes | localStorage `sakina.memorization.review.v1` | `saveReviewList` in `src/lib/memorization.ts` |
| Khatma plan/progress | localStorage `sakina.khatma.v1` | `saveKhatma` in `src/lib/worship.ts` |
| Tasbih counters | localStorage `sakina.tasbih.v1` | `saveTasbih` in `src/lib/worship.ts` |
| Adhkar progress | localStorage `sakina.adhkar.progress.v1` | `saveAdhkarProgress` in `src/lib/adhkar.ts`; called from AdhkarCollection |
| Recording metadata and audio | IndexedDB `sakina.memorization.v1`, stores `meta` and `audio` | `saveRecording`, `updateRecordingMeta`, and `deleteRecording` in `src/lib/recordings-db.ts` |

## Why the existing lock is insufficient

- `withRestoreLock` in `src/lib/restore-journal.ts` requests an exclusive lock named `sakina-local-restore-v1`.
- Journal preparation and recovery use that lock.
- The normal localStorage writer functions above are synchronous and do not request a shared lock.
- The normal IndexedDB writer functions open and commit their own transactions without checking the restore lock.
- A lock used only by restore code cannot prevent writers that never request it from racing with restore.
- The backup export's double-read consistency check is a conservative detection mechanism, not a cross-tab lock or an atomic snapshot.
- The same-tab custom event `sakina:local-data-changed` is notification only; it does not serialize writes and does not coordinate other tabs.

## Required design before enabling restore

1. Introduce one documented coordination contract with a single lock name shared by all participating code.
2. Every normal write to the six allowlisted localStorage keys and both recording stores must acquire a shared/read lock for the entire write operation.
3. Restore and recovery must acquire the matching exclusive/write lock for the entire critical section, including rollback journal creation, destination writes, verification, and journal cleanup.
4. No code path may write allowlisted data directly outside the coordinated storage APIs. Audit and test every writer, including settings autosave and UI actions.
5. Keep read operations nonblocking only if they cannot observe a partially restored dataset; otherwise they must also participate in the contract or be gated by startup/restore state.
6. If Web Locks are unavailable, do not silently fall back to an in-process queue in a browser: disable restore with a clear explanation. The existing browser behavior for pending recovery should remain fail-closed.
7. Verify lock behavior in multiple tabs: ordinary writers may coexist; restore waits for all active writers; new writers wait while restore holds the exclusive lock; aborted/failed restore releases the lock and leaves a recoverable journal.
8. Add failure-injection tests for each boundary: after journal persistence, during each localStorage key write, during IndexedDB clear/put, after data writes but before journal deletion, and during recovery retry.
9. Re-read the complete resulting dataset after restore and compare it with the validated backup before deleting the rollback journal.
10. Do not silently overwrite recording ID conflicts. The UI must explain that restore is a full replacement of the allowlisted local dataset and require explicit confirmation, or a separately designed merge must remap every colliding ID and all references safely.

## Safe next implementation sequence

- First refactor normal writes behind coordinated APIs, preserving existing validation and error behavior.
- Make writer functions asynchronous only where necessary and update every caller to await completion or surface a real failure.
- Add shared-lock tests for localStorage and IndexedDB writers, plus browser-level multi-tab tests.
- Only then implement the actual import/restore transaction with explicit full-replacement confirmation.
- Keep restore preview-only until the entire sequence passes CI and browser-level verification.

## Scope and privacy

This coordination work concerns only the existing allowlisted SAKINA local data. It must not include bundled Quran text, remote audio streams/cache, browser permissions, authentication tokens, secrets, or unrelated localStorage keys. Backups and recordings remain on-device; no network upload is part of this design.
