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
- Automated tests: 13 test files, 112 tests passed on test commit `d68c3382b2fb6f3e9dcbd837bc494bd0506a1f9b` (including the journal-deletion failure/retry regression); production build and dependency audits passed on the same commit.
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


## Follow-up source audit — 2026-11-23

A targeted static scan was completed against branch `sakina-security-audit` at `ef13ea767ef1f741b4b6cfb3625386d731028de6` across 60 application-owned TypeScript/TSX modules (excluding generated route metadata, UI primitives, and test files). The scan searched for direct localStorage mutation calls and IndexedDB database/object-store mutation entry points.

Findings:
- The six allowlisted app-data localStorage persistence paths remain encapsulated in the six coordinated save APIs documented above; no additional direct `localStorage.setItem`, `removeItem`, or `clear` calls targeting app data were found in the scanned application modules.
- Recording-store writes remain in `src/lib/recordings-db.ts`, where save, metadata update, and delete are wrapped by the shared write lock.
- Restore journal writes and replacement operations remain in `src/lib/restore-journal.ts`, under the restore lock.
- `src/integrations/supabase/previewAuthStorage.ts` contains direct localStorage operations for Supabase/Lovable preview authentication session storage. These are a separate auth-storage adapter and are intentionally excluded from the backup/restore allowlist; they must not be treated as application-data writers or copied into a local backup.
- This was a source-level scan of the named application modules, not a runtime instrumentation audit and not proof against third-party code, browser extensions, DevTools edits, or future changes. Real multi-tab browser verification remains outstanding.

## Remaining failure-injection and browser gates

Existing automated tests cover interruption during localStorage recovery writes, an IndexedDB transaction abort during replacement, retry, malformed/missing journal fields, orphaned journal audio, invalid audio payloads, incomplete source recordings, post-write read-back mismatch with journal retention, and a simulated journal-database deletion failure after verified replacement followed by a successful retry.

Still not independently verified:
- Real browser Web Locks contention across separate tabs.
- A browser process/tab termination at each persistence boundary.
- Explicit failure of IndexedDB `clear` and individual `put` requests (the existing abort test verifies transaction rollback after a write request is issued, not every request-level failure mode).
- Explicit request-level failure of each IndexedDB `clear` and `put` operation remains untested separately; the existing transaction-abort test and the new journal-deletion failure/retry test cover transaction rollback and the post-verification deletion boundary.
- End-to-end startup-gate behavior in a real browser with an actual pending journal.

Restore therefore remains preview-only and must not be enabled. The next test session should use an isolated browser profile and disposable test data, first verifying browser family/version and Web Locks support, then exercising two-tab contention and the outstanding failure points. No production storage, merge, publish, rollback, or live configuration changes are authorized.


## Latest regression test result — 2026-11-23

- Added a failure-injection test that lets recovery replace the local data and pass full read-back verification, then forces deletion of the rollback journal to fail.
- The test verifies the journal remains available, the original data has been restored, and a second recovery attempt completes and removes the journal.
- The first CI attempt exposed an assertion misuse in the new test (112 total, 111 passed). The assertion was corrected in commit `d68c3382b2fb6f3e9dcbd837bc494bd0506a1f9b`.
- CI for that exact commit succeeded: 13/13 test files, 112/112 tests, production build, dependency audits, and audit lint.
- Security verification run: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45235524193
- Audit lint run: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45235524199


## Browser verification follow-up — 2026-11-26

The earlier browser-gate status above is historical and is superseded for the checks listed here. On branch `sakina-visual-identity-emerald-gold`, commit `076d99e56bb3b17db51950d46b8906af4a281989`, the real-browser workflow completed successfully in Chromium, Firefox, and WebKit:

- Workflow run: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45862821732
- All three browser jobs completed with a successful conclusion.
- Each engine exercised the settings/backup UI, verified that import remains preview-only and the restore button stays disabled for both recording policies, and checked Arabic RTL/no horizontal overflow at mobile and desktop viewport sizes.
- Each engine exercised the actual journal-protected replacement and preserve-existing merge paths with isolated browser profiles, including verification of local settings, recording metadata/audio, conflict preservation, and journal cleanup.
- The workflow exercised real two-tab Web Locks contention using the application's lock helper.
- It created a pending rollback journal, simulated a recovery storage-write interruption, verified that the journal remained pending, then reloaded the application and verified that startup recovery restored the prior localStorage value and removed the completed journal before the Settings heading rendered.
- The application CI on the same work branch also passed ESLint, the complete unit suite, and the production build (workflow run 45859075600).

These results close the previously listed real-browser multi-tab contention and basic pending-journal startup-recovery checks for the tested Chromium, Firefox, and WebKit engines. The startup test verifies recovery before the Settings page becomes visible; it is not a literal browser-process kill/power-loss test.

### Remaining gates — do not enable restore yet

- Add explicit IndexedDB request-level failure injection for each relevant `clear` and `put` request (metadata and audio stores), verifying transaction abort, rollback, retained journal, and successful retry. Existing unit coverage exercises a transaction abort after a recording write request is issued, but does not independently fail every request.
- Test abrupt tab/process termination at carefully selected persistence boundaries in an isolated disposable browser profile, where feasible, and verify recovery on the next launch.
- Re-run the complete application CI and browser matrix on the exact final commit after any further changes.
- Keep the user-facing restore action disabled until the outstanding failure gates and final review are complete.

No production data, Quran source/text, authentication, RLS, remote services, deployment, merge to main, or live configuration was changed by this verification. Restore remains preview-only.


## IndexedDB mutation-boundary fault injection — 2026-11-26

The restore engine and recovery tests now inject a transaction abort immediately after each of the four recording-store mutation calls has been queued:

- metadata store `clear`
- audio store `clear`
- metadata store `put`
- audio store `put`

For the import/restore path, each case verifies that the pre-import local data, recording metadata, and audio remain intact after rollback and that the journal is cleared only after rollback succeeds. For the recovery path, each case verifies that an aborted transaction leaves the journal pending and the current dataset unchanged, then a clean retry restores the protected snapshot and removes the journal.

This is transaction-abort fault injection at each mutation boundary. It does not yet simulate every individual `IDBRequest.onerror` event independently, nor a literal browser process termination at every persistence boundary; those remain separate hardening work.

### Verification on the exact tested commit

- Commit: `576999d8a4493dccec308785430bc974fb44ceb7`
- Application verification workflow: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45863930461 — successful; ESLint, 14 test files, 137 tests, and production build all passed.
- Real-browser workflow: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45863930364 — successful in Chromium, Firefox, and WebKit.

The restore action remains disabled. Remaining gates are individual IndexedDB request-error injection, abrupt browser/tab termination testing at selected persistence boundaries, and final review on the exact commit intended for any future activation.


## Tab-close interruption verification — 2026-11-26

The browser verification script now includes a separate durable-journal/tab-close scenario. In an isolated browser context, it:
1. Waits until the app startup gate has completed.
2. Creates a rollback journal from the current local state.
3. Changes the protected setting to a deliberate test-only tampered value.
4. Confirms the journal is pending, then closes the tab before invoking recovery.
5. Opens a fresh tab in the same browser context and navigates to Settings.
6. Verifies that startup recovery restores the original setting and removes the journal before the Settings heading becomes visible.

The expanded browser matrix passed on the exact commit `a534a9230e3e7b527137a187b391642e2bc57568` in Chromium, Firefox, and WebKit:
https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45864834972

This verifies a real tab-close/reopen boundary with persisted browser storage. It is not equivalent to forcibly killing the browser process or simulating power loss during an individual IndexedDB persistence operation. Those stronger crash scenarios and true per-request IndexedDB error injection remain outstanding. The restore UI remains preview-only and disabled.


## IndexedDB request-error and browser-process restart follow-up — 2026-11-26

### Individual request-error injection

The unit suite now exercises asynchronous IndexedDB request errors at both recording-store `put` call boundaries:

- Metadata-store `put` boundary: a duplicate-key `add` request is issued in the same read-write transaction to produce a genuine asynchronous `ConstraintError` request error.
- Audio-store `put` boundary: the same duplicate-key request-error technique is applied to the audio object store.
- Import/restore tests verify the failed transaction rolls back, prior local settings and recording metadata/audio remain intact, and the rollback journal is removed only after rollback succeeds.
- Recovery tests verify the failed transaction leaves the journal pending and the current dataset unchanged, then a clean retry restores the protected snapshot and removes the journal.

These are real asynchronous IndexedDB request-error events generated at the corresponding `put` mutation boundaries. The application handles the resulting transaction error/abort; it does not attach separate per-request `onerror` handlers.

The `clear` boundaries remain covered by transaction-abort injection immediately after each `clear` call is queued. An independent native request-error injection for `clear` is not yet covered. This distinction is intentional and must remain visible in the verification record.

### Browser tab-close and process-restart checks

The browser script now seeds a known valid settings snapshot before preparing the journal in both interruption scenarios. This avoids treating the app's normal creation of default settings after successful recovery as a restore mismatch.

The process-restart scenario uses a persistent temporary browser profile, closes the Playwright persistent context (clean browser-process shutdown), then launches a new persistent context against the same profile. It verifies the pending journal is recovered before Settings becomes visible and that the exact prior settings snapshot is restored.

This is a clean process shutdown/relaunch test. It is not a forced process kill, OS crash, or power-loss simulation.

### Verification

- Unit/application verification on commit `d9862b51a07eca2184e096c2844e4c3574209010`: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45870815025
  - ESLint passed.
  - 14/14 test files passed.
  - 141/141 tests passed, including the metadata/audio request-error cases in both import and recovery paths.
  - Production build passed.
- Real-browser matrix on commit `f2978aac1ac2e552d1b95f0887e05723ff8a78dc`: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45871050566
  - Chromium: success.
  - Firefox: success.
  - WebKit: success.
  - All three engines passed the read-only preview checks, mobile/desktop RTL layout checks, journal-protected restore/recording checks, two-tab Web Locks contention, recovery after a simulated storage-write interruption, tab-close/reopen recovery, and clean browser-process restart/recovery.

The browser-test fixture commit verified by the matrix above is `f2978aac1ac2e552d1b95f0887e05723ff8a78dc`. Subsequent changes further isolated interruption snapshots from the settings provider and added a Chromium-only forced-process-termination scenario; those changes are recorded below.

### Remaining gates — restore stays disabled

- Native request-error injection for the IndexedDB `clear` requests remains outstanding; the current coverage is transaction abort after scheduling each clear.
- Forced abrupt browser-process termination or power-loss simulation at selected persistence boundaries remains outstanding.
- Perform a final source/runtime review before considering activation.

The restore UI remains preview-only and disabled. No merge to `main`, deployment, production data mutation, Quran text/source change, authentication/RLS change, or live-service configuration change was made.


## Forced Chromium process-termination verification — 2026-11-26

A Chromium-only hard-termination scenario was added using a disposable persistent profile:

1. Start Chromium with a unique temporary user-data directory.
2. Wait for the startup gate and Settings page to become ready.
3. Seed a known Quran reading-position snapshot, persist the rollback journal, and change the allowlisted reading-position value to a test-only tampered marker.
4. Identify all Chromium processes associated with that exact temporary profile and terminate them with `SIGKILL`, rather than closing the Playwright context cleanly.
5. Relaunch Chromium against the same persistent profile.
6. Wait for the app startup gate, then verify that the original reading-position snapshot has been restored and the pending journal has been removed before Settings becomes visible.

The test uses the Quran reading-position key rather than the settings key so that the Settings provider cannot overwrite the test value with its normal in-memory defaults while the tab is being closed or the browser is relaunched.

### Exact verification result

- Code commit: `ac625c610d45443572cc5b05050232eaebccd48e`
- Browser workflow: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45872382196
- Overall result: successful.
- Chromium: successful, including the forced process-termination and same-profile recovery scenario.
- Firefox: successful for the full browser matrix.
- WebKit: successful for the full browser matrix.

This verifies abrupt Chromium browser-process termination with a pending durable journal and recovery on the next launch. It does not simulate an operating-system crash, power loss, or storage hardware losing writes that had not reached durable media.

### Remaining gates — restore stays disabled

- Independent native `IDBRequest.onerror` injection for each IndexedDB `clear` request remains outstanding. The current tests cover transaction abort immediately after scheduling each clear, and genuine asynchronous request errors at metadata/audio `put` boundaries.
- Final source/runtime review is still required before any future decision to enable restore.

The restore UI remains preview-only and disabled. No production data, Quran source/text, authentication/RLS, remote services, deployment, or live configuration was changed.


## IndexedDB clear-request failure semantics review — 2026-11-26

A targeted attempt was made to observe an individual native `IDBRequest` error event on each `IDBObjectStore.clear()` request by aborting the transaction immediately after scheduling the clear. The deterministic unit-test implementation does not dispatch an individual error event for those not-yet-processed clear requests when the transaction is aborted in that way. An assertion that assumed otherwise failed in CI and was removed; no test is allowed to claim an event that the engine did not emit.

The remaining coverage is now described precisely:

- Each metadata/audio `clear` call has a dedicated transaction-abort boundary test in both backup import and journal recovery.
- Separate tests produce genuine asynchronous IndexedDB `ConstraintError` request-error events in the metadata and audio stores by issuing duplicate-key `add` requests.
- Those request errors occur in the same read-write transaction after the two clear operations have been queued. The tests verify that the entire transaction rolls back atomically, so neither clear nor any later write is partially committed.
- Import tests verify the pre-existing settings, metadata, and audio remain intact after rollback.
- Recovery tests verify the journal remains pending after failure and that a subsequent clean recovery restores the protected snapshot and removes the journal.

A deterministic, portable way to force the native `clear()` request itself to fail independently of its transaction was not established. `clear()` has no key/value constraint input that can reliably induce a `ConstraintError`; low-level storage/I/O failures are engine/environment failures rather than deterministic application-level fixtures. The test suite therefore covers the transaction-level consequence of a genuine request error after clears are queued, while explicitly not claiming independent native `clear.onerror` injection.

The failed experimental assertions were reverted. Production restore/recovery code was not changed. The UI remains preview-only and the restore action remains disabled. No merge, deployment, live data mutation, Quran content/source change, or auth/RLS change was made.


## No-Web-Locks orphan preservation hardening — 2026-11-26

The startup recovery path for browsers without Web Locks previously checked only whether the active snapshot record existed before deleting an otherwise empty journal database. That could discard orphaned audio rows if the snapshot record were missing.

The fail-closed path now reads both the active snapshot and the journal audio-store keys before any database deletion:

- If a snapshot exists, startup remains blocked with the existing Web Locks requirement.
- If no snapshot exists but audio rows remain, startup is blocked and the journal database is preserved for inspection; no orphaned audio is deleted.
- The journal database is deleted only when both the active snapshot and audio store are empty.

A unit test stubs a browser environment without `navigator.locks`, seeds orphan journal audio without a snapshot, verifies recovery rejects with the orphan warning, and reads the audio-store keys back to prove the orphan row remains.

This is a fail-closed data-preservation fix. It does not enable restore, change normal local writes, or touch user recording data outside the recovery journal. CI verification for this change is pending; recent GitHub Actions attempts have failed before exposing any job steps or downloadable logs, so those failures are not being represented as test results.
