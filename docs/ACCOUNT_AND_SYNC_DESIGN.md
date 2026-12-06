# SAKINA — Account, Privacy, and Optional Cross-Device Sync Design

**Status:** Design proposal only. Not implemented.  
**Branch:** `feature/adhan-muezzin-download-library`  
**Purpose:** Define a privacy-first account and sync boundary for the browser/PWA and Android experience before any cloud schema or authentication UI is added.

## Current source-grounded state

- User settings are stored in browser `localStorage` under a versioned key. The settings include the selected prayer calculation method, madhhab, font/theme/accessibility preferences, Hijri adjustment, and optional latitude/longitude plus a user-facing location label.
- Quran reading position/bookmarks, khatma, tasbih, and memorization review state are stored locally using versioned local keys.
- Personal memorization recordings are stored in IndexedDB. They are not part of a demonstrated cloud upload flow.
- The backup/export feature creates an encrypted file on the device. It includes supported local settings and worship/reading state plus personal recordings. The saved location may therefore be present in a backup. The password is used locally and is not sent to a server.
- Supabase browser/server client utilities and auth middleware exist in source, but no account/login route, cloud-sync server function, application table query, database migration, RLS policy, or SQL policy test was found in the reviewed branch snapshot.
- Consequently, cross-device account sync is **not implemented or verified** by this source review. Do not describe the current local backup as cloud sync.

## Data classification and default handling

| Data category | Current location | Proposed default |
| --- | --- | --- |
| Theme, font sizes, senior mode, calculation method, madhhab, Hijri adjustment | Local storage | Local only; optionally sync harmless preferences after explicit opt-in |
| Prayer/Qibla location coordinates | Local settings | Local only by default; separate, clear opt-in before cloud sync; allow removal |
| Quran reading position and bookmarks | Local storage | Eligible for optional sync, only after account sign-in and explicit sync consent |
| Khatma plan and tasbih counts | Local storage | Eligible for optional sync, only after explicit consent |
| Memorization review schedule/notes | Local storage | Separate opt-in; explain that it is personal learning data |
| Personal voice recordings | IndexedDB | Device-only by default; never upload automatically; any future cloud backup requires a separate explicit action and clear storage/retention disclosure |
| Encrypted backup file and backup password | User-controlled file/device | Never upload automatically; never store the backup password |
| Authentication access/refresh tokens | Supabase Auth client storage/session | Never include in app data backups, sync payloads, logs, analytics, or error reports |

## User experience requirements

1. Account creation and sign-in are optional. Core Quran reading, worship tools, and local data must continue to work without an account or internet connection.
2. Explain the difference between **local data**, **encrypted backup file**, and **optional cloud sync** in plain Arabic.
3. Before enabling sync, show the exact categories to be synced and their destination. Location and memorization data must not be silently included.
4. Provide independent controls to pause sync, turn off a category, export data, delete cloud data, and sign out.
5. A sign-out must not erase local Quran progress or recordings. Account deletion and local-data deletion are separate, clearly confirmed actions.
6. On a second device, show whether the device is local-only, signed in, syncing, offline, or waiting for conflict resolution. Never claim a successful sync before the server confirms it.
7. Keep local data available offline. A temporary network failure must not block reading or worship features.

## Proposed cloud model — only after explicit approval

Use a small versioned schema, for example:
- `user_sync_preferences`: one row per authenticated user, with per-category consent and sync state.
- `user_reading_state`: the user's validated reading position and bookmarks.
- `user_worship_state`: khatma and tasbih state.
- `user_memorization_state`: review state only if separately enabled.
- Do not create a cloud recordings table in the first sync release.

Every row must be owned by the verified authenticated user. Use a stable primary key, `user_id` foreign key to `auth.users(id)`, timestamps, and a version/revision field for conflict handling. Do not accept an arbitrary client-supplied `user_id` as proof of ownership.

For each exposed table:
- Enable RLS.
- Revoke unnecessary privileges from `anon` and `authenticated`, then grant only the required operations.
- Create separate role-scoped policies for SELECT, INSERT, UPDATE, and DELETE.
- Bind both existing-row access and resulting-row ownership to `(select auth.uid()) = user_id` where appropriate.
- Add indexes for policy filter columns.
- Add pgTAP tests that prove both allowed and denied cases for anonymous users, the owner, and a different authenticated user.
- Run `supabase test db` against a disposable database before deployment.

## Server authorization requirements

- The client token-attacher only forwards the access token; it is not an authorization decision.
- Every server function that reads or writes private data must validate the access token with `supabase.auth.getClaims()` (or a server-confirmed `getUser()` where a fresh user record is required) before accessing data.
- TanStack Start route visibility or a client-side sign-in check is not a substitute for authorization inside the server function itself.
- Derive the owner ID from verified claims. Ignore/reject client-supplied ownership identifiers.
- Use the publishable key for user-scoped requests subject to RLS.
- Keep secret/service-role clients out of browser bundles and use them only for narrowly scoped administrative tasks with independent server-side authorization. They bypass RLS.
- Do not log bearer tokens, refresh tokens, backup passwords, private notes, coordinates, or recording contents.

## Sync and conflict rules

- Treat the local device as usable offline; queue only opted-in, validated changes.
- Use per-record revision/version and server timestamps. Do not resolve conflicts by blindly overwriting the newer server or local record.
- For reading position, present a deterministic latest-progress choice with a visible last-updated time; preserve bookmarks as a mergeable set.
- For khatma/tasbih, merge only where semantics are well-defined; otherwise show a conflict choice rather than silently adding counts twice.
- For review state, preserve distinct review records and resolve edits by revision; do not merge free-text notes without a clear rule.
- Make sync operations idempotent and retry-safe. A retry must not duplicate bookmarks, counts, or records.
- Never auto-upload audio blobs or infer permission to upload from the user enabling sync for other categories.

## Required delivery sequence

1. Approve the data categories and consent wording.
2. Implement account screens and session lifecycle without changing local storage formats.
3. Add versioned SQL migrations, least-privilege grants, RLS policies, indexes, and pgTAP tests.
4. Implement one low-risk sync category first (reading position/bookmarks) behind an explicit opt-in.
5. Test two different users and two devices, including offline edits, expired sessions, sign-out, account deletion, retries, and conflicts.
6. Add other categories one at a time after tests pass. Keep recordings local in the first release.
7. Verify privacy controls, data export/deletion, Android/PWA behavior, and server deployment before claiming completion.

## Non-goals and safeguards

- No automatic migration of local data to cloud.
- No account requirement for core app features.
- No automatic recording upload.
- No change to Quran text, audio catalogue, local storage keys, authentication settings, remote Supabase configuration, or RLS until the implementation is separately reviewed and explicitly approved.
- No cloud-sync completion claim until real multi-user and multi-device tests pass.


## Application route and account-entry architecture review

**Reviewed at branch HEAD:** `8ad2a8f7aad5c53ccb3ca9ae808debe4e12eb93b`.

- The generated route tree currently contains the home page and feature routes for Quran, recitation, memorization, adhkar, prayer times, Qibla, khatma, calendar, favorites, and settings. It contains no account, sign-in, sign-up, or profile route.
- `src/routes/__root.tsx` owns the shared document shell and wraps all child routes with `SettingsProvider`, `RecitationProvider`, and `AppShell`. This is the common application boundary, not a suitable place to require authentication for all users.
- `src/components/AppShell.tsx` renders the desktop sidebar, mobile drawer, and mobile quick-navigation bar from `NAV_ITEMS`. Adding an account item there would make it a first-class navigation destination; that is not necessary for an optional account and would increase navigation clutter.
- `src/routes/settings.tsx` already explains local persistence, location privacy, and encrypted local backup. It is the best initial entry point for a compact **الحساب والمزامنة الاختيارية** section, with a separate account route only after the user chooses to manage an account.
- The home page quick-access cards are derived from `NAV_ITEMS`; do not add account sign-in there as a mandatory onboarding step.
- `src/start.ts` registers `attachSupabaseAuth` as function middleware. The client middleware forwards the current access token when one exists; this does not authenticate an anonymous user or authorize private data access.
- `src/integrations/supabase/auth-middleware.ts` contains `requireSupabaseAuth`, which verifies a bearer token with `supabase.auth.getClaims(token)` and provides the verified `userId` and claims in middleware context. However, this middleware is not registered globally and no account route or application sync server function currently applies it in the reviewed route tree.
- Do not register `requireSupabaseAuth` globally: doing so would risk making the anonymous/offline application depend on a signed-in session. Apply verified authentication only to the future account/sync server functions and any explicitly protected account route group.
- The settings provider reads and writes its own local settings state through `localStorage`. Account/session state should be a separate provider or isolated account feature; it must not gate `SettingsProvider`, the Quran reader, or worship routes.

### Recommended staged UI and route design

1. Add a small account/sync card inside Settings with three honest states: **غير مسجّل — البيانات على هذا الجهاز**, **مسجّل — المزامنة متوقفة**, and **المزامنة مفعّلة للفئات التي وافقت عليها**. Show only states that the server/client can actually verify.
2. Keep the default action as **إنشاء حساب أو تسجيل الدخول (اختياري)**. The user must be able to dismiss the card and continue using every existing feature anonymously.
3. Add a dedicated account-management route only for sign-in, sign-up, session status, consent categories, sync pause, export/delete cloud data, and sign-out. It must not replace or move the existing local backup controls.
4. Keep authentication UI and session lifecycle separate from local reading/worship storage. Sign-out must never clear local progress or recordings.
5. Protect each future server function that accesses private data by applying `requireSupabaseAuth` (or an equivalent verified-claims check) inside that server function. A protected route or client-side check alone is insufficient.
6. Keep all current routes public and offline-capable. Only cloud actions should show a sign-in/network requirement; they must fail gracefully without blocking local reading and worship.

This is an architecture recommendation only. No route, component, authentication middleware registration, storage key, Supabase schema, RLS policy, or remote setting was changed by this review.


## Authentication session lifecycle and offline-isolation review

**Reviewed at branch HEAD:** `53c11a355d112576c1fe7552636ef05d6aabbd7b`.

### Current implementation observations

- `src/integrations/supabase/client.ts` creates a browser Supabase client with `persistSession: true` and `autoRefreshToken: true`. It uses `brokeredPreviewStorage()` as its auth storage.
- `src/integrations/supabase/previewAuthStorage.ts` returns browser `localStorage` outside its recognized embedded preview zones. The brokered postMessage path is limited to those preview zones; it is not a general cross-device session mechanism.
- The auth storage adapter directly accesses browser storage in several operations. A future optional account UI must treat storage access failures as an account/session availability problem, not as a reason to stop rendering the app. Do not initialize or read auth state as a prerequisite for `SettingsProvider`, Quran, worship, or offline routes.
- `src/integrations/supabase/auth-attacher.ts` calls `supabase.auth.getSession()` in client middleware to forward an access token when present. Forwarding a locally stored token is transport behavior, not proof of identity or authorization.
- `src/start.ts` registers this token-attacher globally for every server function. The lazy Supabase client factory throws when its required URL or publishable key is unavailable. Therefore, any future server function that inherits this global middleware may fail before its handler runs if the Supabase environment is not configured, even if that function is unrelated to accounts. This is a coupling to resolve deliberately before adding general-purpose server functions; do not solve it by removing CSRF protection.
- `requireSupabaseAuth` validates the supplied bearer token with `getClaims(token)` and derives `userId` from the verified subject. It should be composed only into server functions that access private account/sync data, not installed as a global requirement for anonymous app functionality.
- The repository snapshot contains no application account route or app-owned server function using Supabase. Session lifecycle, email verification, password reset, sign-out behavior, expired-session UX, and multi-device revocation are therefore not verified as product behavior.

### Required account lifecycle behavior

1. **Anonymous / local-only:** The app starts without waiting for Supabase, a network request, or browser auth storage. Quran and worship state continue to load from their existing local stores.
2. **Sign-in requested:** Initialize the auth client only inside the account feature. If configuration, storage, or network is unavailable, show a clear account-only error and preserve the anonymous app.
3. **Session restored:** Treat `getSession()` as a way to obtain the session/token for client behavior, not as server-side proof of identity. The server must validate the bearer token with `getClaims()` (or use `getUser()` when a fresh server-confirmed user record is required).
4. **Session refresh:** Allow the Supabase client to refresh its session when online. A failed refresh must transition the account UI to an expired/re-authentication-needed state; it must not clear local reading or worship data.
5. **Offline:** Keep the last known account display state clearly marked as not currently verified, and disable cloud operations with a retry path. Do not claim a sync or account status that could not be confirmed online.
6. **Sign-out:** Call Supabase sign-out and confirm the resulting auth state. Clear only auth session state and any explicitly account-scoped in-memory cache. Never clear localStorage keys for reading, worship, settings, or IndexedDB recordings.
7. **Account deletion:** Keep separate from sign-out and separate from local-data deletion. Require re-authentication/confirmation, delete server-owned data through an authorized server path, and explain that local data remains unless the user separately chooses to remove it.
8. **Storage unavailable:** Account sign-in may be unavailable or require a separately designed supported storage strategy. The rest of SAKINA must remain usable; do not silently downgrade to insecure or ephemeral behavior while displaying a persistent-session promise.

### Pre-implementation blockers and tests

- Decouple global token attachment from mandatory Supabase client construction, or make its no-configuration/no-storage behavior explicitly safe and tested. Preserve the existing global CSRF middleware in `src/start.ts`.
- Avoid accessing auth state from the root component or global settings provider. Keep account/session state in an isolated feature boundary.
- Add tests for missing environment variables, blocked localStorage, offline startup, expired/invalid access tokens, refresh failure, sign-out without local-data loss, and direct invocation of protected server functions without a valid bearer token.
- Verify two independent browser profiles/users, Android browser/PWA session restoration, and account sign-out while offline/online before making cross-device or session-revocation claims.

This review adds no account UI, auth code, storage migration, server function, Supabase schema, RLS policy, or remote configuration. These findings are design constraints for the next implementation stage.


## Local backup restore and future sync conflict review

**Source review:** `src/lib/backup.ts`, `src/lib/backup-crypto.ts`, `src/lib/quran-storage.ts`, `src/lib/worship.ts`, `src/lib/memorization.ts`, and `src/lib/recordings-db.ts`. This is a source review, not a runtime test.

### What the current local backup actually does

- Backup format version 1 contains a fixed allowlist of five localStorage keys: settings, Quran reading/bookmarks, one khatma plan, tasbih totals, and memorization review items. It also exports personal recording metadata and audio blobs from IndexedDB.
- Export validates the supported local values and refuses to produce a purportedly complete backup when localStorage cannot be read, a supported value is corrupt, IndexedDB is unavailable, or recording metadata/audio is missing, invalid, orphaned, or duplicated.
- The encrypted envelope uses PBKDF2-SHA-256 with 600,000 iterations and AES-256-GCM. The backup password is used locally; this format is a user-controlled file, not a cloud-sync payload.
- Restore is merge-only for localStorage: a key is written only when the destination key is absent. Existing keys are skipped, not overwritten—even if the existing value is corrupt. This protects existing data but means restore does not merge individual bookmarks, khatma progress, tasbih counts, or review entries into an already-present key.
- If a localStorage write fails, restore attempts to remove keys it added. If the later IndexedDB recording import fails, it again attempts to remove those newly added keys. This is compensating rollback, not a single atomic transaction spanning localStorage and IndexedDB; rollback itself is best-effort.
- Recording import is stronger within its own boundary: metadata and audio are inserted with `add()` in one IndexedDB read-write transaction across both stores. Existing IDs are skipped and duplicate IDs inside the incoming backup are rejected. A transaction failure aborts the recording writes together.
- Reading bookmarks are identified by the stable verse pair `surah:ayah`; the reader rejects duplicate bookmark keys during validated load. The reading-position schema bounds surah and ayah independently, but this reviewed schema alone does not prove that an ayah number exists in that particular surah.
- Khatma storage currently represents one plan with `days`, `start`, and completed day indexes. It has no plan ID or event history, so blindly combining two devices' `done` arrays cannot distinguish the same completion replayed twice from distinct activity.
- Tasbih storage is a map of counter names to integer totals. It has no operation/event IDs or per-device sequence. Adding device totals together would double-count a counter after retries or repeated imports.
- Memorization review entries have IDs and can be treated as individually addressable records, but the reviewed list schema does not enforce uniqueness of IDs or include an edit revision/deletion marker. Notes and status edits therefore need explicit conflict semantics before sync.
- Personal recordings have stable IDs, but they remain device-local. Matching IDs are treated as the same recording and skipped during restore; different IDs are distinct records even if the audio sounds similar. Do not deduplicate recordings by title, surah range, or audio similarity.

### Safe future sync rules — not implemented

1. **Separate the three flows:** retain the current encrypted local backup as file export/import; design cloud sync as a distinct authenticated, consent-gated service; do not silently upload a backup file or its password.
2. **Bookmark set:** use a unique key scoped to the authenticated user and verse identity (surah, ayah). Use idempotent insert semantics so replay cannot create a second bookmark. Deletion requires a tombstone or explicit remove event so an offline device cannot resurrect a removed bookmark.
3. **Reading position:** keep a single logical current position per user (or explicitly per device if that is the selected product behavior). Attach a server revision and update time; if two devices advance concurrently, use a documented deterministic rule or ask the user to choose. Do not use untrusted client wall-clock time as the only conflict authority.
4. **Khatma:** introduce a stable plan ID and separate completion event IDs before cross-device merging. Preserve multiple plans/history. Treat each completion as an idempotent event keyed by its ID; never union day indexes from unrelated plans.
5. **Tasbih:** replace raw-total addition with uniquely identified increment operations (or a server-atomic increment with an idempotency key). A retry of one tap must have the same operation ID and must not count twice. Do not sum snapshots from devices.
6. **Memorization review:** enforce unique item IDs; track record revision and updated/deleted state. Preserve distinct review events; resolve concurrent note/status edits by revision with a visible conflict path rather than silently merging free text.
7. **Recording library:** exclude audio blobs and recording metadata from the first cloud-sync release. Any later upload needs a separate explicit user action, storage/retention limits, deletion behavior, and rights/privacy review. Keep existing local recordings intact on sign-out.
8. **Sync queue:** persist each opted-in operation with a stable operation ID, category, schema version, base server revision, and retry state. The server must deduplicate operation IDs and return the authoritative revision. Never mark an operation synced until the server confirms it.
9. **Deletion and consent:** represent cloud deletions with tombstones until all supported devices have observed them or a safe retention policy expires. Turning off a category must stop new uploads and explain whether existing cloud copies are retained or deleted.
10. **Server boundary:** validate the authenticated user on every sync operation, derive ownership from verified claims, enforce RLS and unique constraints, and commit related changes in a database transaction. A unique conflict key plus idempotent insert/upsert can protect retries, but generic upsert alone is not a conflict-resolution policy.

### Implementation gates

- Do not change backup format v1 or current local storage keys as part of the sync design.
- Before sync implementation, define IDs/revisions/tombstones and migration rules for the existing ID-less khatma plan and aggregate tasbih totals. A one-time initial snapshot may be offered with an explicit user-confirmed baseline; do not fabricate historical increment events.
- Add tests for repeated import, partial localStorage failure, IndexedDB transaction abort, duplicate/missing recording IDs, repeated sync operation IDs, concurrent bookmark add/remove, two-device reading-position conflicts, khatma plan separation, tasbih retry deduplication, review-note conflicts, and deletion tombstones.
- Test the same cases with two independent accounts and devices, including offline queue replay and sign-out. Do not claim cross-device sync until these tests and a deployed server-backed flow are verified.

The current implementation remains a local encrypted backup and local-only data store. This section records design constraints only; it does not add cloud sync, alter local data, change backup format, or upload recordings.


## Backup and restore test-coverage audit

**Reviewed source files:** `src/lib/backup.ts`, `src/lib/backup-crypto.ts`, `src/lib/quran-storage.ts`, `src/lib/recordings-db.ts`, `src/routes/settings.tsx`, `src/test/backup.test.ts`, `src/test/backup-crypto.test.ts`, `src/test/memorization.test.ts`, and `src/test/worship.test.ts`. Source inspection only; test execution was not available in this review.

### Existing test coverage confirmed in source

- Backup tests cover validated export, rejection of corrupt supported local data, unsupported backup versions, malformed Base64 audio, merge-only local key restore, preserving an existing recording with the same ID, and importing a recording absent from the destination.
- Encryption tests cover encrypt/decrypt round-trip, wrong password, tampered ciphertext, minimum password length, and rejection of downgraded KDF parameters.
- Recording tests cover save/list/read/rename/delete, empty audio, ID collision refusal, transaction abort when an audio value cannot be structured-cloned, malformed/zero-byte audio, corrupt metadata reporting, and refusal to overwrite corrupt metadata.
- Reading and worship tests cover corrupt/unavailable storage protection, duplicate bookmark filtering in the reader, invalid tasbih values, and khatma date/day validation.

### Gaps that must be tested before calling restore production-hardened

1. **Backup duplicate recording IDs:** `backupSchema` validates each recording but does not enforce unique IDs across the incoming array. The lower-level IndexedDB importer rejects duplicates later; add a parser-level test and preferably reject before any localStorage writes.
2. **Restore rollback after partial progress:** no test currently forces a later localStorage write to fail after an earlier key was restored, or forces IndexedDB import to abort after local keys were added. Assert the original local keys and recording stores remain unchanged after each failure.
3. **Existing corrupt destination keys:** current merge-only behavior skips any non-null destination key without validating it. This is non-destructive, but the UI must not imply that the corresponding backup data repaired that key. Add an explicit test and consider a per-key warning in the restore result.
4. **Verse-to-surah validation:** the generic reading position schema allows ayah values up to 286 for every surah. The reviewed backup validation uses that generic schema and does not check the verified Quran dataset's actual ayah count for the selected surah. Add dataset-aware validation at backup import/export boundaries, without rewriting or silently dropping existing data.
5. **Review record identity:** the review-list schema caps list size but does not enforce unique item IDs. Add duplicate-ID validation before future merge/sync logic; retain a safe recovery path for existing malformed local data.
6. **Unencrypted legacy file path:** the settings UI accepts a non-encrypted legacy JSON backup after a warning. Add tests that the confirmation is required, cancellation performs no writes, and malformed/oversized legacy files are rejected before restore.
7. **File and memory limits:** test the exact 50 MiB boundary, a file just over it, and the 36 MiB plaintext boundary. Include a large recording backup on a constrained mobile browser profile; the UI limit alone does not prove peak memory use is safe.
8. **Browser storage failure:** test blocked localStorage reads/writes, IndexedDB open errors, quota exhaustion, blocked database upgrades, and browser shutdown/transaction abort during restore. Report partial/failed state honestly; never show a success toast on a failed restore.
9. **Round-trip completeness:** add a fixture with all five local keys plus multiple recordings, and verify values, metadata, and audio bytes after encrypt/export/import. Include zero recordings and no local keys.
10. **No silent overwrite:** test that a destination's existing settings, bookmarks, khatma, tasbih, review list, recording metadata, and audio remain byte-for-byte unchanged when IDs collide or a category already exists.

### Technical interpretation

IndexedDB read-write transactions provide an atomic boundary for the metadata/audio stores in the recording importer; an abort rolls back the changes made in that transaction. That guarantee does not extend to the separate localStorage writes performed by the outer backup restore. The current compensation loop is therefore best-effort across storage systems, not a global atomic restore. See the IndexedDB transaction references in the official platform documentation.

The current settings screen also supports importing legacy unencrypted JSON after a confirmation warning. Keep this compatibility path explicit and tested; do not silently treat an unencrypted file as protected.

### Next implementation order

- First add parser-level unique-ID checks and the missing regression tests above.
- Then add Quran-dataset-aware verse validation that refuses invalid imported references without mutating existing local data.
- Only after those tests pass should restore UX be refined to report skipped, corrupt, and unavailable categories separately.
- Do not change the existing backup format, remove legacy import, migrate local keys, or add cloud sync as part of this audit.
