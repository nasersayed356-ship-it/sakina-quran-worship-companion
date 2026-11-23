# Local Restore vs. Normal Writes — Coordination Review
Date: 2026-11-23
Branch: sakina-security-audit
Initial review HEAD: a446d6c9b6b929ea483181de7d1b924edd66a06f
Follow-up implementation: shared exclusive lock for recording writes and restore journal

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
- The six normal localStorage writer functions above remain synchronous and do not request the coordination lock.
- Recording writes (`saveRecording`, `updateRecordingMeta`, `deleteRecording`) now acquire the shared exclusive lock through `withLocalDataWriteLock` before opening IndexedDB and hold it through transaction completion.
- Restore journal preparation/recovery now acquire that exact same lock through `withLocalDataRestoreLock`.
- The single exclusive lock is intentionally conservative: recording writes serialize with each other as well as with restore. A future shared/exclusive read-write lock can improve throughput only after cross-tab behavior is tested.
- A lock used only by restore code cannot prevent writers that never request it from racing with restore.
- The backup export's double-read consistency check is a conservative detection mechanism, not a cross-tab lock or an atomic snapshot.
- The same-tab custom event `sakina:local-data-changed` is notification only; it does not serialize writes and does not coordinate other tabs.

## Required design before enabling restore

1. The shared lock contract is now implemented in `src/lib/local-data-lock.ts`; normal recording writes and restore journal operations use the same lock name and exclusive mode.
2. Migrate all six allowlisted localStorage writer APIs to the same lock. This requires converting their save functions to async and updating every caller to await completion and surface failures.
3. Audit for direct writes to allowlisted keys and recording stores; no write path may bypass the coordinated APIs.
4. Keep reads gated or otherwise prove they cannot observe a partially restored dataset.
5. In browsers without Web Locks, normal writes may continue but restore/recovery must remain unavailable with a clear explanation. Never use an in-process queue as a cross-tab substitute.
6. Add real browser multi-tab tests: a writer must block behind restore; restore must wait for an active writer; a failed writer must release the lock; a failed restore must retain a recoverable journal.
7. Add failure-injection tests for each boundary: after journal persistence, during each localStorage key write, during IndexedDB clear/put, after data writes but before journal deletion, and during recovery retry.
8. Re-read the complete resulting dataset after restore and compare it with the validated backup before deleting the rollback journal.
9. Do not silently overwrite recording ID conflicts. The UI must explain that restore is a full replacement of the allowlisted local dataset and require explicit confirmation, or a separately designed merge must remap every colliding ID and all references safely.

## Safe next implementation sequence

- Next refactor localStorage writes behind coordinated APIs, preserving validation and UI error behavior.
- Add tests for IndexedDB writer lock participation and the browser Web Locks contract (including multi-tab contention).
- Only after all writers participate should the actual import/restore transaction be implemented with explicit full-replacement confirmation.
- Keep restore preview-only until the entire sequence passes CI and browser-level verification.

## Scope and privacy

This coordination work concerns only the existing allowlisted SAKINA local data. It must not include bundled Quran text, remote audio streams/cache, browser permissions, authentication tokens, secrets, or unrelated localStorage keys. Backups and recordings remain on-device; no network upload is part of this design.
