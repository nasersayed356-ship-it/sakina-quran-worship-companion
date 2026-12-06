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
