# Local Restore vs. Normal Writes — Coordination Review
Date: 2026-11-23
Branch: sakina-security-audit
Initial review HEAD: a446d6c9b6b929ea483181de7d1b924edd66a06f
Latest implementation HEAD: 080d714a3c9ed74f5ae2aa03e6679c27985ea422
Follow-up implementation: shared exclusive Web Lock for all allowlisted localStorage and recording writes, restore journal operations, and backup snapshot export

## Decision

Do not enable or expose actual backup restoration yet. All identified normal localStorage and IndexedDB writer APIs now participate in the same exclusive Web Lock as restore journal preparation/recovery. Automated tests exercise every writer API against a serialized lock-manager test double, including a restore request queued while a writer holds the lock. This is not yet a real browser multi-tab test, and the complete restore failure-injection and post-restore verification sequence is not implemented. Preview-only import remains the correct product behavior.

## Allowlisted local data and coordinated write paths

| Data | Storage | Coordinated writer |
|---|---|---|
| Quran reading position and bookmarks | localStorage `sakina.quran.reading.v1` | Async `saveReading` in `src/lib/quran-storage.ts`; QuranReader and FavoriteVerses await it |
| Settings | localStorage `sakina.settings.v1` | Async `saveSettings` in `src/lib/settings.ts`; SettingsProvider handles completion and errors |
| Memorization review list and notes | localStorage `sakina.memorization.review.v1` | Async `saveReviewList` in `src/lib/memorization.ts`; MemorizationStudio awaits it |
| Khatma plan/progress | localStorage `sakina.khatma.v1` | Async `saveKhatma` in `src/lib/worship.ts`; KhatmaView awaits it |
| Tasbih counters | localStorage `sakina.tasbih.v1` | Async `saveTasbih` in `src/lib/worship.ts`; TasbihView handles completion |
| Adhkar progress | localStorage `sakina.adhkar.progress.v1` | Async `saveAdhkarProgress` in `src/lib/adhkar.ts`; AdhkarCollection handles completion |
| Recording metadata and audio | IndexedDB `sakina.memorization.v1`, stores `meta` and `audio` | `saveRecording`, `updateRecordingMeta`, and `deleteRecording` in `src/lib/recordings-db.ts` |

## Coordination contract

- `src/lib/local-data-lock.ts` defines the shared lock name `sakina-local-restore-v1`.
- Every normal localStorage writer API above calls `withLocalDataWriteLock` in exclusive mode. They return `Promise<boolean>`; validation, storage, or lock-acquisition failures are reported as `false` rather than becoming unhandled rejections.
- Recording writes call `withLocalDataWriteLock` before opening IndexedDB and hold the lock through transaction completion.
- Restore journal preparation/recovery use `withLocalDataRestoreLock` with the same lock name and exclusive mode.
- The single exclusive lock is intentionally conservative: writers serialize with one another as well as with restore. A shared/exclusive read-write lock is deferred until browser contention behavior is proven.
- In browsers without Web Locks, ordinary writes may continue, but restore/recovery fails closed with an explanatory error. The in-process queue is used only outside the browser and is never treated as cross-tab protection.
- The same-tab custom event `sakina:local-data-changed` is notification only; it is not a lock and does not coordinate tabs.
- Backup export now holds the same exclusive lock for the complete read/encode/verification operation, preventing coordinated writers and restore from changing the dataset during export. The existing double-read checks remain as defense in depth. This guarantee applies to application code that uses the coordinated writer APIs; direct external DevTools edits or browser storage mutation outside the app are not coordinated.

## Verification completed

- Updated all six allowlisted localStorage writer APIs to acquire the shared lock.
- Updated the application call sites to await asynchronous persistence and handle failure.
- Recording save, rename, and delete remain coordinated with the same lock.
- Added tests for all six localStorage writer APIs, all three recording writer APIs, and a restore request using one simulated exclusive lock manager. The contention test holds the first writer while restore and the remaining writers queue, then verifies no overlapping critical sections.
- Added tests for lock-queue release after failure, lock-acquisition rejection, and the browser-without-Web-Locks policy.
- The simulated lock-manager test validates our participation contract; it does not replace an actual multi-tab browser test.

## Latest CI verification

- Audit lint: successful.
- Security verification: successful on the latest implementation HEAD.
- Automated tests: 13 test files, 110 tests passed.
- Production build: successful.
- These CI checks do not constitute a real multi-tab browser test.

## Required before enabling restore

1. Complete a final exhaustive source audit for direct writes to the six allowlisted localStorage keys or recording stores; the targeted review found writes confined to the coordinated persistence APIs and the journal recovery implementation, but a full browser/runtime audit remains necessary.
2. Run real browser multi-tab tests in supported browsers: normal writer blocks behind restore; restore waits for an active writer; multiple writers serialize; a failed operation releases the lock.
3. Complete failure-injection tests after journal persistence, during each localStorage write, during IndexedDB clear/put, after data replacement but before journal deletion, and during recovery retry.
4. Keep application startup gated until pending recovery finishes; prove no reader or writer can access a partially restored dataset.
5. Re-read the complete resulting dataset after restore and compare it with the validated backup before deleting the rollback journal.
6. Do not silently overwrite recording ID conflicts. The UI must explain that restore is a full replacement of the allowlisted local dataset and require explicit confirmation, or a separately designed merge must remap every colliding ID and all references safely.
7. Verify the full suite and production build on the exact final commit, then perform manual/browser-level verification before considering restore enablement.

## Safe next implementation sequence

- Keep restore preview-only.
- Complete the direct-write audit and browser multi-tab/failure-injection suite.
- Only then implement the actual restore transaction with explicit full-replacement confirmation and verified rollback.
- Do not merge, publish, or change live service settings as part of this branch work.

## Scope and privacy

This coordination work concerns only the existing allowlisted SAKINA local data. It must not include bundled Quran text, remote audio streams/cache, browser permissions, authentication tokens, secrets, or unrelated localStorage keys. Backups and recordings remain on-device; no network upload is part of this design.


## Follow-up implementation — post-restore verification

- `recoverPendingLocalRestore` now rereads all six allowlisted localStorage values plus the complete recording metadata/audio stores after writing the rollback snapshot.
- It compares local values, metadata, recording keys, Blob size/type, and exact audio bytes against the validated journal snapshot.
- The rollback journal is deleted only after all comparisons succeed. Any mismatch throws and retains the journal for a safe retry.
- A regression test deliberately alters a localStorage value during recovery, verifies that recovery refuses to delete the journal, then verifies a clean retry succeeds.
- This verification was added on the audit branch; the follow-up CI run is required to validate the final branch head.
