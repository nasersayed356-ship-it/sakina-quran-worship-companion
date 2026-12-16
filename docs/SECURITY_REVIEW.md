# SAKINA — Frontend Security & Navigation Review

**Review date:** 2026-12-02  
**Reviewed branch:** `feature/adhan-muezzin-download-library`  
**Reviewed head before this note:** `3c86baa9e5ee55155434ba7fa4efe3abb8b7d783`  
**Status:** Focused source review; not a full security certification or runtime test.

## Scope inspected

The review inspected the current versions of:

- `src/components/AppShell.tsx`
- `src/components/ReciterLibrary.tsx`
- `src/components/RecitationPlayer.tsx`
- `src/components/QuranReader.tsx`
- `src/routes/quran.tsx`
- `src/routes/__root.tsx`
- `src/router.tsx`
- `src/lib/quran.ts`
- `src/lib/recitations.ts`
- `src/server.ts`
- `src/lib/error-page.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/styles.css`, `public/sw.js`, and `public/manifest.webmanifest`
- `package.json` and the repository tree for deployment/header configuration.

This is a focused sample of the application source, not a complete line-by-line scan of all 115 TypeScript/JavaScript source files.

## Findings

### 1. DOM XSS — no confirmed sink in the inspected files

No use of `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval()`, or `new Function()` was found in the inspected application files.

Quran text and reciter names are rendered through normal React text interpolation in the reviewed components. This preserves React's normal text escaping; do not replace it with raw HTML rendering.

### 2. Recitation audio host validation — positive control

`src/lib/recitations.ts` validates the MP3Quran API's server field before using it:

- requires HTTPS;
- rejects embedded credentials, custom ports, query strings, and fragments;
- restricts the hostname to `mp3quran.net` or its subdomains;
- validates surah numbers against the reciter's declared surah list before constructing the MP3 URL.

This is a useful allowlist boundary. Preserve it if the audio catalogue is refactored.

### 3. External links — reviewed examples are explicit

The reviewed Quran attribution links use fixed Tanzil URLs and include `target="_blank"` with `rel="noreferrer"`. The rare-recitation catalogue also contains authored, fixed external references and explanatory rights notes. No user-controlled URL flow was identified in these reviewed components.

A repository-wide link audit is still outstanding.

### 4. Quran route parameters — guarded before display

The route accepts integer `surah` and `ayah` search values. The reader then validates the requested position against the verified 114-surah dataset before applying it. Invalid positions are not used to index or render a surah. The jump and range controls also enforce verse bounds.

### 5. Security response headers / CSP — configuration gap to resolve

The reviewed repository tree contains no `public/_headers`, Wrangler configuration, or other obvious deployment header policy file. The custom server entrypoint currently forwards the TanStack response and creates its own HTML response for catastrophic SSR failures; those custom error responses set only the content type.

This does **not** prove that an upstream hosting layer is not adding headers. The live response must be inspected once the actual deployment endpoint and provider are confirmed.

Do not add a broad CSP blindly. The app currently loads Google Fonts and uses TanStack Start's generated scripts; audio and Supabase also require known network destinations. A strict nonce/hash CSP needs integration with the actual SSR document generation so that the header and generated script/style elements agree. First inventory runtime origins and test a report-only policy, then enforce it after browser verification.

Baseline response headers should be implemented at the confirmed common response boundary and verified on both normal and error responses. Avoid a static `_headers` file until the hosting/runtime path is settled.

### 6. Back navigation — no custom override found in the shell

`AppShell` uses TanStack Router links and does not install a custom `popstate` or global Back handler. The reviewed shell therefore does not appear to hijack browser history. This is preferable to an ad-hoc handler, but it does not prove the Android system Back experience is correct in every state.

Required runtime cases remain:
- navigate Home → Quran → a reciter/library screen, then use browser/Android Back;
- open and close the mobile navigation sheet, then use Back;
- use Back after opening a Quran deep link with `surah` and `ayah` search values;
- verify that Back returns through in-app history rather than unexpectedly exiting the installed PWA;
- verify forward navigation and refresh/deep-link restoration.

## Actions and next gates

1. Complete a repository-wide source scan for unsafe DOM sinks, URL construction, unsafe link attributes, and untrusted data reaching navigation or media elements.
2. Confirm the real hosting/runtime provider and inspect live response headers on success, redirect, and error responses.
3. Inventory all external origins used by fonts, audio, Supabase, and any other integrations.
4. Introduce a report-only CSP only after the nonce/hash integration plan is confirmed; do not ship `unsafe-inline` or `unsafe-eval` as a shortcut.
5. Add baseline security headers at the common server boundary after checking provider compatibility.
6. Run automated route/back-navigation and Android installed-PWA tests before marking navigation as verified.

## Verification limits

No build, lint, unit test, browser automation, Android installation, live HTTP-header check, or deployment was run as part of this source-only review. No production configuration, authentication, RLS, or user data was changed.


## Follow-up review — external library links and runtime origin inventory

A second focused pass inspected `ReciterLibrary.tsx`, `RecitationPlayer.tsx`, `SurahRecitation.tsx`, `AppShell.tsx`, `styles.css`, `routes/quran.tsx`, `lib/quran-storage.ts`, and the Supabase browser/auth middleware modules.

### External link rendering

- The rare-recitation and adhan catalogues store authored, fixed HTTPS URLs in source data. They are rendered as ordinary React text and anchor attributes, not as HTML strings.
- Their new-window links use `target="_blank"` with `rel="noopener noreferrer"`.
- The catalogue explicitly distinguishes archive references from downloadable/re-hostable audio and records that audio quality and reuse rights have not been checked. Keep that distinction.
- No URL supplied by a user or read from the Quran search parameters is used as a catalogue `href`.

This is a positive result for the inspected catalogue components, not a repository-wide proof that every link is safe.

### Runtime origins observed in inspected source

| Resource | Observed origin / destination | Use |
| --- | --- | --- |
| Web fonts | `fonts.googleapis.com`, `fonts.gstatic.com` | CSS/font loading in the root route |
| Reciter catalogue | `www.mp3quran.net` | JSON API fetch |
| Recitation media | `mp3quran.net` and subdomains | Audio URL built only after host allowlist validation |
| Rare archive links | Primarily `misrquran.gov.eg`, plus a small number of named external references | User-initiated navigation; not automatically embedded media |
| Supabase | Runtime-configured `SUPABASE_URL` / `VITE_SUPABASE_URL` | Auth/data client; exact hostname depends on deployment configuration |

This inventory is only for the source files inspected. It is not yet sufficient to author a complete CSP. In particular, inspect actual Supabase configuration, all app routes, and browser network requests before finalizing `connect-src`, `media-src`, `img-src`, `font-src`, and `script-src`.

### Navigation and reading-state review

- The app shell uses Tanstack Router `Link` elements for internal navigation and does not replace browser history with custom global Back handling.
- The mobile navigation sheet closes on an in-app link selection. No custom `popstate` listener was found in the reviewed shell.
- Quran position and bookmark state are stored in local storage and parsed through Zod schemas; the Quran page additionally validates the position against the loaded Quran dataset before displaying it.
- These source observations do not replace installed-PWA tests on Android. The system Back key, sheet dismissal, deep links, and app exit behavior remain unverified at runtime.

### Header boundary confirmation

The custom server entrypoint's normal response path forwards the TanStack response without adding security headers. Its catastrophic SSR HTML response currently adds only `content-type`. The root document loads generated scripts and external Google Fonts. This confirms that a CSP or common baseline-header change must be designed with the actual SSR adapter and hosting layer, not added as an untested static policy.

### Decision

No source-code change was made in this follow-up pass: the reviewed external links are fixed and explicitly marked, and no confirmed exploitable DOM XSS issue was identified in these files. The remaining work is broader coverage and runtime verification. Do not describe the project as XSS-free or as having a deployed CSP until those gates pass.


## Follow-up review — route coverage and modal Back behavior

**Reviewed branch head:** `af5530c9832eb6ce3fd6f5eb2add587fb3868c6f`

A third focused pass reviewed all route modules present under `src/routes/` (including the root, Quran, audio, worship, calendar, favorites, khatma, memorization, prayer-time, Qibla, Qiyam, and settings routes), the router factory, and the shared Radix-based Sheet, Dialog, Drawer, and AlertDialog wrappers.

### Route/history observations

- `src/router.tsx` creates the default TanStack Router without a custom history implementation and enables scroll restoration.
- The reviewed route modules do not implement direct `window.history.back()`, `history.go()`, `popstate`, `location.assign()`, or `location.replace()` handling. The settings page uses TanStack `useNavigate` for its in-app return to Home.
- Internal shell navigation uses TanStack `Link` anchors. The root error recovery page uses a normal `href="/"` for a full navigation back to the root; this is confined to the error boundary rather than normal section navigation.
- Quran deep-link values are query parameters, and the route validates their primitive type before the reader applies dataset bounds as described above.

### Important unresolved risk — Android system Back while a sheet/dialog is open

The mobile navigation menu is a controlled Radix Dialog/Sheet overlay. Its state is controlled by React, and selecting an internal navigation link closes it. The shared Sheet and Dialog wrappers do not themselves add a browser-history entry or register a system-Back integration.

Consequently, source inspection alone cannot establish that pressing Android's system Back key while the menu is open will dismiss the overlay before leaving the current route or exiting the installed PWA. The same class of question applies to other open dialogs/drawers. This is a **runtime verification requirement**, not a confirmed defect: browser/PWA behavior varies by platform and installed mode.

Do not add a global `popstate` handler or synthetic history entries as a speculative fix. Such code can desynchronize TanStack Router history and create double-back or trapped-navigation bugs. First test the installed Android PWA with the menu and each commonly used modal open; if it fails, implement a narrowly scoped, state-aware solution and add regression tests.

### Shared overlay component observations

- Sheet and Dialog are Radix Dialog primitives; they provide dialog semantics and controlled open-state APIs.
- Drawer wraps Vaul's Drawer primitive.
- The wrappers expose open-state control but do not document an Android system Back contract in this repository.
- No custom global Back handler was introduced during this review.

### Decision and next gates

No application code was changed in this pass. The evidence identifies no confirmed source-level route-history override, but it also does not justify marking Android Back as verified. Before release, execute and record these cases on a real Android device in the installed PWA and in a normal browser tab:

1. Home → Quran → another section; system Back returns to the previous section.
2. Open the mobile navigation Sheet; system Back closes the Sheet first and leaves the route unchanged.
3. Open a Dialog and a Drawer; system Back dismisses the topmost overlay first.
4. Open a Quran deep link with valid and invalid search values; Back returns to the prior in-app location without unexpectedly exiting.
5. After overlays are closed, system Back follows normal route history and exits only at the intended application boundary.
6. Refresh a nested route and use Back/Forward; verify route restoration and scroll behavior.

No build, lint, unit test, browser automation, Android installation, or live deployment test was run. No production configuration, authentication, RLS, or user data was changed.


## Follow-up review — audio URL trust and local recording lifecycle

**Reviewed after commit:** `93e10394b44a68d2ce019f16ddf2ddc1053c880d`

This focused pass reviewed `src/lib/recitations.ts`, `src/components/ReciterLibrary.tsx`, `src/components/AdhanDownloadCard.tsx`, `src/components/RecitationPlayer.tsx`, `src/components/ArabicAudio.tsx`, `src/components/MemorizationStudio.tsx`, `src/components/AppShell.tsx`, and `src/lib/nav.ts`.

### Remote audio and external link observations

- MP3Quran's API endpoint is a fixed HTTPS URL. Its response is parsed as untrusted data before entries become selectable.
- `safeAudioServer` rejects non-HTTPS URLs, credentials, explicit ports, query strings, fragments, and hosts outside `mp3quran.net` and its subdomains. Audio URLs are then built from this validated server base and an integer surah number that must exist in the moshaf's parsed surah list.
- The reciter library and adhan/archive catalogues use authored, static HTTPS destinations in the reviewed files. Their external new-tab anchors include `rel="noopener noreferrer"`.
- The `ArabicAudio` component accepts a `src` prop without performing its own URL validation. The inspected memorization call sites supply browser-created `blob:` URLs derived from locally recorded or locally stored audio Blobs, not arbitrary remote URLs. Keep this component's caller contract narrow; any future remote caller must validate its URL before passing it in.

### Confirmed resource-lifecycle defect and correction

The memorization library created object URLs for locally stored recordings and revoked them when an individual recording was deleted. However, its unmount cleanup captured the initial, empty `audioUrls` state because the effect had an empty dependency list. URLs created later during the component's lifetime could therefore remain unreleased when leaving the page.

**Correction committed:** `41bd60a6b0ade5a7847c4d8e8b7cd63346ad5680`

- Added a ref-backed map tracking every object URL created for a stored recording.
- Added a mounted-state guard after the asynchronous IndexedDB read, so a read that resolves after navigation away cannot create a new object URL after cleanup.
- Added a second existence check after the asynchronous IndexedDB read to avoid creating duplicate object URLs when repeated requests overlap.
- Kept immediate URL revocation on deletion and removed the URL from the tracking map.
- The unmount cleanup now marks the component unmounted and revokes every URL currently tracked by the ref, rather than reading a stale state snapshot.
- Follow-up hardening committed separately: `0adc1a3a74fe0520be8e517c911901188f07fccc`; the updated source was fetched and the mounted-state setup, post-await guard, and cleanup reset were verified.
- The pending unsaved recording preview already had its own effect cleanup and remains unchanged.

The changed file was fetched again after the commit; the ref-backed map, overlapping-request guard, delete cleanup, and unmount cleanup were all confirmed in the returned source.

### Decision and remaining verification

This is a bounded resource-leak correction, not evidence of an XSS vulnerability. No arbitrary remote audio URL was found at the inspected memorization call sites. Continue to treat `ArabicAudio.src` as trusted input only.

No build, lint, unit test, browser automation, or Android runtime test was run after this source change. No audio files, user recordings, authentication, RLS, production settings, or live deployment were changed.

## Follow-up review — baseline response headers

**Change commit:** `76855626762d36895bbff8584d3e56ffc65d336f`

The custom `src/server.ts` response boundary now applies the following baseline headers to both normal TanStack responses (including normalized catastrophic SSR responses) and the custom outer-catch HTML error response:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`

The helper creates a new `Response` using the original response body, status, status text, and copied headers, then sets the three policy headers. It does not consume the original response body.

### Deliberately not enabled

- No enforcing or report-only CSP was added. The generated SSR scripts, styles, Google Fonts, audio hosts, and runtime-configured Supabase origin still need complete inventory and browser-network verification before a CSP can be authored safely.
- No HSTS, Permissions-Policy, COOP, COEP, or CORP policy was added because deployment hostname/subdomain behavior and the app's geolocation/device-orientation/audio requirements have not been verified at runtime.
- The existing TanStack CSRF middleware and Supabase auth middleware were not changed.

### Verification limits

The source was re-fetched from the feature branch after the write. This confirms the committed helper and both response paths contain the header application. No build, lint, unit test, browser test, Android PWA test, or live HTTP response inspection was run. An upstream hosting layer may still override or add headers; inspect actual deployed responses before treating these as effective production headers.


## Follow-up review — Quran dataset, device storage, and remote reciter catalogue

**Reviewed branch head:** `b9ae22de6989e0f65fae5cb64bef0eccdc558f12`

This pass inspected `src/lib/quran.ts`, `src/data/quran/quran.json`, `src/test/quran.test.ts`, `src/routes/quran.tsx`, `src/lib/quran-storage.ts`, `src/lib/settings.ts`, and `src/lib/recitations.ts`.

### Quran source integrity — positive controls

- The runtime validator requires 114 surahs, sequential surah IDs, verse counts matching each surah's declared count, sequential verse IDs, and a total of 6,236 verses.
- The existing test suite pins SHA-256 fingerprints for the source Uthmani XML and metadata XML, then compares every JSON surah's metadata and every verse text/index against those source XML files.
- Tests also cover selected surah counts, basmala handling, malformed/incomplete datasets, navigation boundaries, and copying Quran text unchanged.
- The runtime route imports the bundled Quran JSON and refuses to present an unverified fallback if validation/loading fails. The UI explicitly discloses that a fresh app launch offline is not guaranteed.
- The bundled JSON retains the Tanzil attribution and no-modification notice. Do not normalize or rewrite the displayed Quran text.

These are meaningful source-integrity controls, but this pass did not execute the test suite. The checked-in tests are not evidence that the current environment's build or test command passes.

### Device-local state validation

- Reading position and bookmarks are parsed with bounded Zod schemas; malformed JSON, out-of-range values, or storage exceptions fall back to an empty state rather than being trusted.
- Settings use per-field validation and bounded values for font scaling, coordinates, Hijri adjustment, and enumerated calculation/madhhab choices. Invalid fields fall back individually to defaults.
- Storage keys are versioned. Preserve the current versioned-key/migration discipline when changing persisted shapes.
- This source review did not find user-controlled stored values being interpreted as HTML or executable code in these modules.

### Remote reciter catalogue boundary

- The MP3Quran response is treated as untrusted data. The parser checks record shapes and positive integer identifiers, validates HTTPS audio servers against the exact `mp3quran.net` domain or its subdomains, rejects credentials/ports/query/fragment, and filters surah IDs to the 1–114 range.
- Audio URLs are generated only for a surah present in the parsed moshaf's allowed list. The API endpoint itself is a fixed HTTPS URL.
- This protects the reviewed reciter URL construction path; it does not establish the trustworthiness, copyright status, or audio quality of every remote recording.

### Decision and verification limits

No application code change was justified by this source pass. The reviewed Quran and local-storage paths have useful validation and regression-test coverage already present. The remaining high-value gates are to execute the existing tests/build in the project environment, complete a repository-wide source scan (the attempted broad connector scan exceeded the call budget), inspect deployed HTTP headers at the real origin, and test the installed Android PWA.

No build, lint, unit test, browser automation, Android runtime test, or live HTTP inspection was run during this pass. No Quran text, user data, authentication, RLS, deployment, or production configuration was changed.

## Follow-up review — server boundary, fallback page, and PWA cache

- Rechecked the shared server response wrapper, Start request middleware, root document shell, Supabase auth attachment and generated auth/admin/cron helpers, navigation metadata, and the service worker.
- The shared response boundary currently applies `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`. It does not yet emit a Content Security Policy. The root document loads Google Fonts and TanStack's generated scripts; the fallback error document also contains an inline style block. A policy must therefore be designed against the rendered document and runtime resource inventory, not guessed from source imports.
- Removed the fallback error page's inline `onclick` reload handler. The retry control is now a same-URL anchor, preserving the reload action without an inline JavaScript event handler.
- The service worker only considers same-origin, explicitly listed icons and content-hashed build assets for caching. It rejects non-GET and range requests, checks successful response status and expected content type, avoids responses marked `private` or `no-store`, and bounds cache entries. This is a source-level review, not a browser/offline test.
- The error-capture helper still keeps the most recently captured error in mutable module-level state. In a concurrent Worker runtime, request interleaving can associate a captured error with a different failing response. This remains an open diagnostic-isolation risk; no speculative async-context rewrite was made.
- The generated Supabase admin helper uses a service-role key and bypasses RLS by design. It must remain server-only; this pass did not establish any route call site or expose the key. The cron-auth helper also remains unmodified pending complete call-site and runtime review.
- The Start configuration retains the CSRF middleware for server functions and the global error middleware. Neither was removed or weakened.
- No CSP was added: nonce propagation through the framework-generated scripts/styles and a tested origin allowlist are not yet established. A report-only rollout should follow a complete resource inventory and browser observation.
- No build, lint, unit, browser, Android, deployment, or live-origin header test was run in this pass. No auth, RLS, user data, or production configuration was changed.

## Follow-up correction — request-isolated SSR error diagnostics

- Removed the module-level `lastCapturedError` slot and the `consumeLastCapturedError()` hand-off between requests. A Worker isolate can process multiple requests concurrently, so a response must not consume an error captured while another request was running.
- Kept the useful part of the diagnostic wrapper: Error objects passed to `console.error` are expanded with stack and bounded cause-chain details at the point they are logged.
- The SSR wrapper now logs the generic h3 error response body without attempting to retrieve a process-wide "most recent" exception. This avoids cross-request misattribution; if h3 does not log the originating Error through `console.error`, the original stack may not be recoverable from that generic response alone.
- The change was reviewed against Cloudflare's documented Workers concurrency model. It has not yet been exercised under concurrent Worker-runtime tests.
- No user data, authentication, RLS, deployment settings, or production environment were changed. Build, lint, unit, browser, and Android tests remain unrun.

## Follow-up correction — microphone lifecycle on memorization screen exit

- The recording screen now stops active microphone tracks during unmount and detaches recorder callbacks before stopping the recorder, preventing late `onstop` state updates after navigation away.
- If the browser permission prompt resolves after the user has left the screen, the newly granted stream is stopped immediately instead of starting a background recording.
- If recorder initialization fails after microphone access was granted, acquired tracks are stopped in the error path as well.
- This is a source-level lifecycle correction. Permission-prompt races and navigation during active recording still require browser tests on desktop and Android; no such runtime test was run here.

## Follow-up correction — recording metadata validation and readable error causes

- Tightened the recording metadata schema so a saved verse range cannot end before it starts. Added focused tests for reversed and single-verse ranges; these tests were added but not executed in this environment.
- Corrected error-cause formatting to use actual newline separators rather than the literal two-character escape sequence, so multi-level error causes remain readable in logs.
- Existing IndexedDB tests already cover save/list/read/rename/delete and skipping corrupt metadata. The `fake-indexeddb` package is suitable for Node-side IndexedDB tests, but it is an in-memory implementation and does not replace browser/device verification.
- No dependency versions or lockfiles were changed. No build, lint, unit, browser, Android, or live deployment test was run.

## Follow-up correction — prevent orphan recording metadata

- The recording rename/update operation now checks for an existing metadata record inside the same IndexedDB read-write transaction before writing. It rejects a missing ID rather than using `put()` to create a metadata-only row with no corresponding audio blob.
- Added a regression test that attempts to update a missing recording ID and confirms the library remains unchanged.
- IndexedDB lookup failures are propagated while the transaction rejection is consumed safely; the database is closed in the existing `finally` path.
- Source and test files were re-fetched after the changes. Tests have not been executed; fake IndexedDB coverage still requires a real browser storage check before release.

## Follow-up correction — recording library async action guards

- Added a synchronous in-flight guard to the save action so rapid repeated clicks cannot create multiple recordings for one pending take while the first IndexedDB write is still pending.
- Initial library loading and subsequent refreshes now check the mounted flag before changing React state after asynchronous IndexedDB work completes.
- Playback loading now catches IndexedDB read failures and presents a user-facing error instead of allowing an unhandled rejected promise. It also retains the post-read unmount and duplicate-object-URL guards.
- The save operation still completes if navigation occurs after the user initiated it, preserving the requested local save; UI state and notifications are skipped after unmount.
- These are source-level changes only. No component test, build, lint, browser test, or Android test was run.

## Follow-up correction — reject empty memorization audio

- The recording stop handler now checks the resulting Blob before presenting it as a completed take. If the browser produces no audio bytes, the UI discards the empty take, clears the collected chunk array and recorder reference, leaves the comparison state uncompleted, and asks the user to retry.
- The IndexedDB persistence boundary independently rejects zero-byte audio Blobs before opening a database transaction. This prevents another caller from creating metadata for an empty recording.
- Added a regression test that submits an empty Blob and confirms the recordings library remains empty before a valid recording is saved.
- The test was added but not executed. Browser-specific MediaRecorder behavior, codec output, microphone permissions, and Android device recording still require runtime verification.

## Follow-up correction — reject MediaRecorder runtime errors

- Added an explicit MediaRecorder error handler. A recorder error marks the take as failed, clears collected chunks, stops microphone tracks, resets the comparison-complete state, and informs the user that the take must be repeated.
- The subsequent stop event checks the failure flag and discards the partial Blob instead of presenting it as a completed recording.
- The unmount cleanup now detaches the recorder error callback as well as the data and stop callbacks before stopping the recorder.
- This guards the UI against treating an errored/partial recording as a valid memorization attempt. It does not establish codec reliability or guarantee every browser emits identical event sequences; those require browser and Android runtime tests.
- No tests were added for the React MediaRecorder event sequence in this pass, and no build, lint, unit, browser, or Android tests were run.


## Follow-up correction — browser-selected memorization audio format

- The recorder previously labeled output as `audio/webm` whenever `MediaRecorder.mimeType` was empty. That could mislabel a browser-selected format on platforms that do not produce WebM.
- Added a small MIME negotiation helper that checks a conservative list of audio formats with `MediaRecorder.isTypeSupported()`. If a browser confirms a candidate, the recorder requests it; if construction still rejects that candidate, it retries with the browser default.
- The saved Blob now uses the recorder's reported `mimeType`, then a non-empty chunk type if needed. If neither exists, it leaves the Blob type empty rather than inventing a container label.
- Added unit cases for preferred-format selection, no supported candidate, missing capability probe, and a throwing probe. These tests were added but not executed in this environment.
- MDN notes that `mimeType` reports the selected/actual recording format and that `isTypeSupported()` is only a capability indication; resource constraints can still cause recording failure. Browser/device recording and playback therefore remain mandatory release checks.
- No audio is uploaded, no existing recordings are rewritten, and no production configuration or deployment was changed. Build, lint, tests, desktop browsers, Android, and iOS were not run in this pass.


## Follow-up correction — validate audio when reading IndexedDB

- The recording-audio read path now rejects missing, malformed, non-finite, and zero-byte stored values instead of returning them as playable recordings.
- The metadata listing path now waits for the readonly IndexedDB transaction to complete after reading all rows, rather than closing the database immediately after the request succeeds.
- Added a regression test that injects zero-byte and malformed audio values and confirms they are returned as unavailable; missing IDs remain unavailable as well.
- No existing records are deleted, rewritten, uploaded, or migrated. The change only prevents invalid audio values from being presented for playback.
- Tests were added but not executed in this pass. Browser storage behavior, existing-device data, and actual audio playback still require runtime verification; no build, lint, browser, Android, or deployment test was run.


## Follow-up correction — recording actions after navigation

- Delete and rename operations now check the component's mounted state after their IndexedDB writes complete. The underlying user-requested storage operation is allowed to finish, but the component does not update React state or show a late toast after the user navigates away.
- Delete still revokes the recording's object URL and refreshes the library when the screen remains mounted. Rename refreshes the visible list only while mounted.
- Extended the IndexedDB regression test to verify that renaming metadata leaves the corresponding audio bytes intact.
- The test was added but not executed. This is source/test coverage only; concurrent browser interaction, actual audio playback, build, lint, Android, and deployment remain unverified. No existing user recordings were modified by this repository change.

## Follow-up correction — atomic recording save and quota error recognition

- Recording metadata and its audio Blob are written in one read-write transaction. The save path now attaches the transaction completion handlers before queuing writes and explicitly aborts the transaction if either `put()` call fails synchronously (for example, a structured-clone/DataCloneError while storing the audio). This prevents the earlier metadata write from being committed by itself.
- The abort/completion rejection is consumed while preserving the original write error for the caller.
- Quota detection now checks the IndexedDB error's `name` and legacy `code` structurally instead of requiring `instanceof DOMException`; this accommodates errors created in another JavaScript realm or by compatible test/runtime shims.
- Added a regression test using a non-cloneable audio value to force the audio-store write to fail and verify that neither metadata nor audio remains.
- The test has been added but not executed. Browser-specific quota exhaustion and transaction-abort behavior still require verification in supported browsers and on Android devices. No build, lint, unit, browser, Android, or deployment test was run.

## Follow-up correction — invalidate playback reads after recording deletion

- The memorization library now tracks each pending IndexedDB audio read with a per-recording token.
- When deletion completes, the matching token is invalidated. If the earlier audio read resolves afterward, it cannot create an object URL or update the library UI for the deleted recording.
- Unmount cleanup also clears pending read tokens alongside revoking existing object URLs. A late read checks both the mounted state and its token before creating a URL.
- This is a lifecycle/race-condition safeguard; it does not change stored audio, metadata, or the recording format.
- The change has not been exercised in a browser race test. Build, lint, unit tests, browser, Android, and deployment checks remain unrun.


## Follow-up correction — consume failed recording-list transaction

- The recording library's readonly listing path now handles a failed `getAll()` request by awaiting and consuming the associated transaction rejection before rethrowing the original request error.
- This prevents a transaction abort from producing a second unhandled promise rejection while preserving the request failure for the caller. Successful listing behavior and metadata validation/sorting are unchanged.
- This is a source-level correction. No regression test was added because the existing fake IndexedDB suite does not expose a natural deterministic `getAll()` request-failure trigger; introducing a custom transaction shim solely for this path would add disproportionate test scaffolding. Build, lint, unit tests, browser tests, Android runtime tests, and deployment checks were not run in this pass.
- No recording bytes, metadata, Quran content, authentication, RLS, or production configuration were changed.


## Follow-up correction — release recorder after startup failure

- The microphone startup error path now also checks whether a `MediaRecorder` was already assigned before the failure (for example, if `media.start()` throws).
- When that occurs, recorder callbacks are detached, an unexpectedly active recorder is stopped defensively, the recorder reference is cleared, collected chunks are discarded, and microphone tracks are stopped. The original permission/error UI behavior is preserved.
- This closes a source-level cleanup gap after partial recorder initialization. It has not been exercised with browser-specific MediaRecorder mocks or on physical Android devices; no build, lint, unit, browser, Android, or deployment checks were run.
- No saved recordings, Quran data, authentication, RLS, or production configuration were changed.


## Follow-up correction — prevent duplicate microphone startup

- Added a synchronous in-flight ref guard to the memorization recorder startup path. React state updates alone do not close the interval between two rapid clicks, so repeated activation could otherwise issue multiple concurrent `getUserMedia()` requests before the UI re-rendered.
- The guard is set before requesting microphone access and released in a `finally` block for success, permission denial, initialization failure, and late permission resolution after unmount. Existing stream cleanup remains responsible for stopping a stream that arrives after navigation.
- This is a source-level race-condition correction. No component-level test was added or executed; double-click behavior, permission prompts, and recorder startup still require browser testing on desktop and physical Android devices. No build, lint, unit, browser, Android, or deployment checks were run.
- No saved recordings, Quran data, authentication, RLS, or production configuration were changed.


## Follow-up correction — wait for audio-read transaction completion

- The IndexedDB audio retrieval path now observes the readonly transaction's `complete` event before returning a stored recording, rather than treating an individual request's success as the end of the transaction.
- If the audio request fails, the associated transaction rejection is consumed and the original request error is preserved for the caller. This follows the IndexedDB transaction lifecycle: request success and transaction commit are distinct events.
- Existing malformed/zero-byte audio validation is unchanged. No new failure-injection test was added because the current fake IndexedDB suite does not provide a deterministic request-failure case for this path. No build, lint, unit, browser, Android, or deployment checks were run.
- No stored audio, metadata, Quran content, authentication, RLS, or production configuration was changed.

## Follow-up correction — isolate late MediaRecorder events between retries

- Added recorder-identity checks to the memorization recording callbacks. A delayed `dataavailable` event from an older recorder can no longer append bytes to a newer take's shared chunk list.
- A stale `error` event now only stops its own microphone stream; it cannot mark a newer recording as failed or reset its UI state.
- A stale `stop` event now exits after releasing its own stream and cannot clear the newer recorder reference, consume its chunks, or publish an outdated pending recording.
- This matters because the MediaRecorder API emits a final `dataavailable` event before `stop`, including after certain runtime errors. The event sequence is documented by MDN, but this correction has only been source-reviewed here.
- No regression test was added for the React event interleaving. Build, lint, unit, browser, physical Android, and deployment checks were not run. No saved recordings, Quran data, authentication, RLS, or production configuration were changed.

## Follow-up correction — abort failed recording metadata writes

- The metadata rename/update transaction now explicitly aborts if the object-store write throws synchronously, and consumes the resulting transaction rejection before propagating the original write error.
- This mirrors the atomic failure handling already used by the paired metadata/audio save operation and prevents a failed write path from leaving a partially queued transaction unresolved.
- The parsed metadata schema contains cloneable primitive fields, so no artificial failure-injection test was added solely to force this synchronous IndexedDB exception. This remains source-reviewed only.
- No recording metadata or audio was modified. Build, lint, unit, browser, Android, and deployment checks were not run.

## Follow-up review — recorder event isolation and IndexedDB transaction completion

**Reviewed branch head:** `aecee961316dbc14ea6915f9abb2d75b9e5d8904`  
**Files re-fetched for this review:** `src/components/MemorizationStudio.tsx`, `src/lib/recordings-db.ts`, and `src/test/memorization.test.ts`.

### Recorder lifecycle observations

- `startInProgressRef` closes the same-tick double-start window while the microphone permission request is pending.
- Each recorder's `dataavailable`, `error`, and `stop` handlers compare the recorder instance against `mediaRef.current`. A late event from an earlier take therefore cannot append bytes to, clear chunks from, or reset the state of a newer take.
- The error path marks the take failed and clears buffered chunks. The final `dataavailable` event that can follow a MediaRecorder error is ignored while the failure flag is set; the matching `stop` handler then clears the failed recorder reference.
- The `start()` exception path detaches handlers, attempts to stop a partially initialized recorder, stops microphone tracks, and clears the shared chunk buffer.
- Unmount cleanup detaches recorder handlers and stops the active recorder and microphone tracks.

These guards match the MediaRecorder event lifecycle documented by MDN: a fatal recording error can be followed by a final `dataavailable` event and then `stop`; normal stopping also delivers `dataavailable` before `stop`. This is why failure state and recorder identity must be checked at both handlers.

### IndexedDB transaction observations

- `getRecordingAudio()` waits for both the `get()` request and the readonly transaction completion before returning the stored value.
- `updateRecordingMeta()` verifies that the metadata record exists inside the readwrite transaction before updating it. A synchronous `put()` failure aborts the transaction and consumes the transaction rejection while preserving the original error.
- `saveRecording()` uses one readwrite transaction for metadata and audio, rejects empty audio, and aborts the transaction if either queued write fails synchronously.
- `listRecordings()` waits for transaction completion and consumes the expected transaction rejection when its request fails.

### Remaining verification

The source review found no additional deterministic defect in these inspected paths. The current tests cover metadata validation, MIME negotiation, empty/malformed audio, normal save/read/rename/delete, and missing metadata. They do not yet simulate a browser's delayed MediaRecorder event sequence or force every IndexedDB transaction error mode.

Do not mark this behavior fully verified until the Vitest suite runs and a browser/device test exercises: permission denial, rapid repeated start, error followed by final data/stop, retry while the prior stop event is pending, navigation away during permission prompt, and save/delete/rename under storage quota pressure.

No build, lint, unit test, browser automation, physical Android test, or deployment test was run during this source-review pass.

## Follow-up review — deployment compatibility and repository hygiene

**Reviewed branch head:** source review performed against the current feature branch after the audio accessibility changes.

### 1. GitHub Pages compatibility — blocking architecture mismatch

The repository currently uses TanStack Start, not a plain Vite client-only static entry:

- src/start.ts registers server request and function middleware, including CSRF and Supabase auth attachment.
- src/server.ts dynamically loads @tanstack/react-start/server-entry and exposes a server fetch handler.
- src/integrations/supabase/auth-attacher.ts attaches the active Supabase session to server-function requests.

GitHub Pages is a static hosting target. The current source tree does not establish a static export or an alternative server runtime for these server features. A successful Vite asset build alone would therefore not prove that the full application can run on Pages. Hosting must be selected to support the actual TanStack Start server output, or the app must undergo a separately reviewed static/client-only architecture change with explicit handling for server functions and authentication.

### 2. Project-site base path — confirmed mismatch in current source

The intended project URL is under the repository subpath /sakina-quran-worship-companion/. The current Vite configuration does not set base, so Vite uses / by default. The PWA manifest also sets start_url and scope to /. The root route registers /sw.js with scope /, and the service worker's icon, offline fallback, and asset allowlists use root-absolute paths.

For a Vite project site under https://<owner>.github.io/<repository>/, Vite documents setting base to /<repository>/. All related manifest links, service-worker registration/scope, cache keys, navigation fallback, icon URLs, and router history base must be reviewed together; changing only vite.config.ts would be incomplete. See the Vite static deployment and base-path documentation.

### 3. Deployment workflow — absent by design

The current feature branch has no .github/workflows/ files and no deployment configuration. docs/AI_TOOLING_AND_CI.md explains that CI is intentionally withheld until secure, read-only Artifact Registry access is configured for the lockfile's package tarballs. Do not add a workflow that cannot install dependencies reliably, and do not deploy from this branch without explicit approval.

### 4. Tracked environment file — hygiene issue, no secret key name observed

A root .env file is tracked in the current branch even though .gitignore excludes local environment files. Its variable names are limited to Supabase project identifiers, URLs, and publishable-key variables; no service-role, private-key, password, or token variable name was observed in the file's key names. Values are intentionally not reproduced in this review.

Supabase publishable keys are designed for client use, but environment files should still not be committed as a normal workflow. Keep .env local, maintain a sanitized .env.example, and verify repository history and key types before deciding whether any rotation is required. Do not remove or rewrite history as part of this source-only audit.

### Decision and required gates

- Do not treat the current project as GitHub Pages-ready.
- First resolve the hosting architecture for TanStack Start server routes/functions and Supabase auth.
- Then define one consistent base-path strategy for the chosen host and validate direct route loads, manifest installation, service-worker scope, cache paths, and offline navigation.
- Resolve Artifact Registry access before enabling CI.
- Review the tracked .env hygiene issue without exposing values or rewriting repository history.
- No hosting, environment, authentication, RLS, or production configuration was changed in this review.

## Follow-up review — Supabase authentication wiring and database policy inventory

**Reviewed branch head:** `b6992c39ff5aaab557ca9d7816ed0ca900288ac3`  
**Scope:** Supabase integration modules, `src/start.ts`, route modules, repository tree, Supabase configuration, and Drizzle migration metadata.

### 1. Authentication attachment is registered; server-side authorization is not demonstrated

- `src/start.ts` registers `attachSupabaseAuth` as global function middleware. The browser middleware reads the current Supabase session and forwards its access token in the Authorization header.
- `src/integrations/supabase/auth-middleware.ts` exports `requireSupabaseAuth`. It requires a Bearer JWT, validates its claims with Supabase Auth, and exposes the verified user ID and claims in the downstream function context.
- The server-side `requireSupabaseAuth` middleware is not registered in `src/start.ts`, and no import/use of it was found in the route modules inspected. The tree contains no `*.functions.ts` or API route modules that demonstrate protected database operations.
- Therefore, the presence of the client token-attacher must not be described as proof that server operations are authenticated or authorized. It transports credentials; it does not itself enforce per-user access.

### 2. No database schema or RLS policy definitions are present in the repository snapshot

- `supabase/config.toml` contains only the project identifier.
- The repository tree contains no `supabase/migrations/`, `supabase/seed.sql`, or `supabase/tests/` files.
- `drizzle/schema.ts` is intentionally blank, and `drizzle/migrations/meta/_journal.json` has an empty entries array.
- No application table queries were found in the route modules inspected. This source snapshot therefore does not provide a reproducible database schema, grants, RLS policies, or SQL policy tests to review.
- This does not prove that the remote Supabase project has no tables or policies: dashboard state and remote database configuration are outside this repository inspection.

### 3. Elevated server client requires strict isolation

- `src/integrations/supabase/client.server.ts` creates a server-side client using `SUPABASE_SERVICE_ROLE_KEY`. Its own comments correctly state that this key bypasses RLS and must never enter client bundles.
- No import/use of `supabaseAdmin` was found in the route modules inspected. Keep this module isolated to trusted server-only handlers, and require explicit authorization before any administrative operation. Never import it from browser-facing route/component code.

### 4. Required implementation gates before cloud accounts or sync are enabled

1. Decide which data is truly cloud-backed; keep local-only Quran reading, bookmarks, khatma, tasbih, and recordings local unless the user explicitly enables account sync.
2. For every cloud table, add versioned SQL migrations that create the table, enable RLS, revoke unnecessary grants, and add least-privilege policies tied to `auth.uid()`.
3. Add SQL tests for anonymous and authenticated SELECT/INSERT/UPDATE/DELETE allow/deny cases, and run `supabase test db` against a disposable test project.
4. Apply `requireSupabaseAuth` to every protected server function before it reads or mutates user data; derive ownership from the verified claims, never from a client-supplied user ID.
5. Keep administrative/service-role operations separate, narrowly scoped, and independently authorized. Do not use an admin client as a shortcut around user RLS.
6. Verify the remote project's actual schema, grants, policies, Storage buckets, and Auth settings before claiming the cloud account or synchronization feature is secure or complete.

Supabase's current guidance requires RLS and least-privilege grants for exposed tables, and treats secret/service-role keys as privileged because they bypass RLS. See the official RLS and API-key guidance.

### Decision and verification limits

This is a repository-source inventory, not a live Supabase database audit. No remote SQL, Auth settings, user records, Storage policies, or keys were read or changed. No authentication, RLS, database migration, or production configuration was modified. No build, lint, unit test, browser test, SQL policy test, Android test, or deployment was run.

## Follow-up review — local data inventory and optional cross-device sync boundary

- `src/hooks/use-settings.tsx` and `src/lib/settings.ts` confirm that preferences are loaded from and saved to browser `localStorage`; the settings schema includes optional location coordinates.
- Quran reading position/bookmarks, khatma, tasbih, and memorization review state use versioned local storage keys. Personal voice recordings are held in IndexedDB.
- `src/routes/settings.tsx` explicitly describes local settings and on-device prayer calculations. Its backup flow creates an encrypted file locally; the documented backup includes local state and recordings and may contain the saved location. It does not upload the backup to a server.
- Supabase client/auth modules exist, but the reviewed branch has no demonstrated account UI, cloud-sync function, app data table, migration, RLS policy, or SQL policy test. The current experience must therefore be described as local storage plus user-controlled backup, not cross-device cloud sync.
- Added `docs/ACCOUNT_AND_SYNC_DESIGN.md` as a design-only specification: category-by-category consent, local-first behavior, location and recordings excluded by default, ownership-bound RLS, server-side token verification, conflict handling, and a staged release plan.
- No application runtime code, local storage format, Auth setting, remote database, RLS policy, or user data was changed. No build, lint, unit, SQL, browser, Android, or deployment test was run.


## Automated regression coverage — 2026-12-15

Added `src/test/server-security-headers.test.ts` to exercise the shared server response boundary. The tests assert that the baseline headers are present on:

- successful SSR responses;
- normalized h3 generic 500 error pages;
- catastrophic SSR exceptions converted to the application error page.

The assertions cover `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`. The test suite and production build passed in CI on commit `ba07ea996689a9071423384e2bac8cbc55d023ed`.

This is automated unit-level regression coverage only. It does not replace checking actual response headers through the final Cloudflare deployment, nor does it establish a Content Security Policy. CSP remains deferred until generated SSR script/style nonce or hash handling and all runtime origins are verified.
