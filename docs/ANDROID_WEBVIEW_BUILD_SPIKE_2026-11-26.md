# Android WebView build spike — 2026-11-26

## Scope and safety boundary

This is an isolated experiment on `sakina-android-spike`, based on
`sakina-security-audit` at `fce25d0404bb849324e4307ba950346d2aa979b0`.
It does not alter the normal `vite.config.ts`, the normal `build` script,
application routes, audio implementation, storage, permissions, or deployment.
It does not create an Android project, APK, or AAB.

## Why test TanStack Start SPA mode

The app currently uses TanStack Start with SSR and Nitro. The normal Vite
configuration is wrapped by `@lovable.dev/vite-tanstack-config`, and the
custom `src/server.ts` entry wraps the TanStack server entry to normalize
catastrophic SSR errors. Therefore, a separate Vite config is used for the
experiment and retains `server.entry: "server"`.

TanStack Start documents SPA mode as generating a client-rendered application
shell at `/_shell.html`. SPA mode does not mean server functionality vanishes:
server functions and server routes can still be used, but a static-only host
cannot execute them. Requests that require server handlers must be routed to a
compatible server origin. A shell alone is not proof that all application
routes, auth flows, or server interactions work in a WebView.

## Experimental files

- `vite.android-spike.config.ts`: isolated config enabling
  `tanstackStart.spa.enabled` while preserving the custom server entry.
- `package.json`: adds `build:android-spike`; existing `build` remains
  unchanged.
- `.github/workflows/android-spa-spike.yml`: builds the ordinary SSR app first,
  then the experimental SPA shell, and checks for the generated shell.

## Acceptance criteria

1. The existing production SSR build still succeeds unchanged.
2. The experimental build emits `_shell.html`.
3. The output inventory makes clear whether Nitro/server output is still emitted.
4. Follow-up route smoke tests must cover direct entry and refresh on Quran,
   audio, settings, and other nested routes.
5. Server-dependent operations must be identified and tested against a real
   server; they must not be silently treated as static assets.
6. No offline cold start, background audio, lock-screen controls, or Android
   native behavior is claimed from this build-only experiment.

## Next decision

- If the SPA build produces a viable client bundle while preserving the
  server-entry output, decide whether the Android WebView should load the
  hosted app or a packaged client shell with a separately hosted API.
- If the build fails or the wrapper does not forward the documented SPA
  configuration, stop and investigate the wrapper integration before adding
  Capacitor or native dependencies.
- Native audio remains a separate stage requiring AndroidX Media3,
  foreground-service policy compliance, and physical-device tests.


## First CI result

Run `45783632260` completed successfully on 2026-11-26:

- Exact locked dependency installation succeeded.
- The unchanged production SSR build succeeded.
- The isolated SPA-mode build succeeded and generated
  `.output/public/_shell.html`.
- The build also generated `.output/server/index.mjs`,
  `.output/server/wrangler.json`, and server-side chunks under
  `.output/server/_ssr/`.

This is a key distinction: SPA mode successfully emits a client shell, but this
project's current build still emits a server runtime. It is not a standalone
static-only package that can replace the hosted server. A future WebView must
either use the hosted application origin or package the client shell while
retaining a separately reachable compatible server/API. Direct-route and
refresh smoke tests, auth/server-function behavior, and device tests are still
required.

The first artifact-upload attempt did not include the hidden `.output`
directory because hidden files were excluded by default. The workflow was
corrected to include hidden files so the next run can preserve the build output
for inspection.


## Artifact inspection

The successful rerun produced artifact
`sakina-android-spa-build-output` (artifact ID `15099965661`).
The downloaded ZIP was inspected directly:

- `.output/public/_shell.html` is present and has Arabic `lang="ar"`
  and `dir="rtl"`.
- The shell's initial body is the existing local-data recovery gate
  ("حماية بيانات سكينة" / checking local data), not a bypass around it.
- Client assets are under `.output/public/assets/`, with a referenced CSS
  bundle and route chunks.
- The package entry is `./server/index.mjs`.
- `.output/nitro.json` identifies the `cloudflare-module` preset.
- `.output/server/wrangler.json` binds the public assets directory to
  `ASSETS` and sets `main: "index.mjs"`.
- The archive contains the server runtime, SSR route chunks, and
  `.output/server/index.mjs`.

Therefore, the tested output is a Cloudflare Worker + assets deployment
shape, not a static-only WebView payload. The HTML shell by itself cannot
provide the server functions or route handlers. It also relies on same-origin
asset URLs (for example `/assets/...`), so a packaged shell would need an
explicit asset base strategy and server/API origin strategy.

The workflow now includes a local Wrangler smoke test for direct requests to
`/`, `/quran?surah=2&ayah=1`, `/audio`, `/settings`, `/adhkar`,
and `/memorization`, plus a CSS asset request. Its result is tracked
separately from the build-only pass.


## Local worker smoke-test environment correction

The first local route smoke-test attempt did not reach the worker. Running
`npx wrangler` from the repository root caused npm to read the application's
dependency overrides and stop with `EOVERRIDE` (the `zod` override conflicts
with the direct dependency). This is a test-tool installation conflict, not
evidence of an application route failure.

The workflow now launches Wrangler from `/tmp` and points it at the generated
`.output/server/wrangler.json`, keeping Wrangler's temporary install outside
the application's dependency tree. Per-request curl timeouts were also added.
The direct-route smoke test remains unverified until this corrected run
completes.


## Direct-route and asset smoke-test result

Run `45786352082` completed successfully on 2026-11-26:

- The unchanged SSR production build succeeded.
- The experimental SPA build succeeded and generated
  `.output/public/_shell.html`.
- The generated shell's 26 referenced local assets were checked; the Arabic
  `lang="ar"` / `dir="rtl"` shell and web manifest were verified.
- The referenced stylesheet
  `/assets/styles-B3RJjN47.css` returned HTTP 200 from the local Worker.
- Direct requests through the generated local Cloudflare/Nitro Worker returned
  HTTP 200 and an Arabic RTL HTML document for `/`,
  `/quran?surah=2&ayah=1`, `/audio`, `/settings`, `/adhkar`, and
  `/memorization`.
- The build artifact was successfully uploaded, including hidden
  `.output/` files, for inspection.

Important scope distinction: these route requests were handled by the generated
Nitro Worker. They prove direct-route handling when the server runtime is
present; they do **not** prove that an assets-only host can resolve those routes
or that a packaged WebView can operate without the Worker. The SPA shell is a
startup/recovery guard screen, and the client JavaScript must hydrate before
the full app appears.

TanStack's SPA deployment guidance requires a fallback rewrite to
`/_shell.html` for client-side routes, while server-function and server-route
paths must continue to be forwarded to a compatible server. The Android design
must therefore keep these paths separate rather than treating every request as
a static file. See the official
[SPA mode guide](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode).

## Current conclusion

The build spike is now green for SSR preservation, SPA shell generation,
direct-route responses through the Worker, RTL document delivery, and local
shell CSS delivery. This is enough to proceed to a separate static-fallback
routing test and a browser hydration test. It is not yet evidence of offline
cold start, full client-side route navigation, authenticated server-function
calls, IndexedDB recovery inside Android WebView, or native background audio.


## Static SPA browser hydration result

Run `45786908609` completed successfully on 2026-11-26 using Ubuntu 24.04
and Chromium:

- The ordinary SSR build and the experimental SPA build both succeeded.
- The generated local Cloudflare Worker returned HTTP 200 for the six
  previously listed application routes, each with Arabic RTL document markup.
- The stylesheet referenced by the SPA shell returned HTTP 200.
- A separate assets-only static server applied the documented SPA fallback:
  extensionless application routes served `/_shell.html`, while missing
  assets and server-only endpoints were not silently rewritten to HTML.
- Chromium opened `/quran?surah=2&ayah=1` directly, hydrated the Quran route,
  and verified the local recovery gate completed, RTL remained active, and
  there was no horizontal overflow at a 390px viewport.
- Chromium opened `/audio` directly and verified the local reciter catalog
  rendered.
- Chromium opened `/settings` directly, then used client-side navigation back
  to the Quran route.
- The browser test reported no same-origin HTTP errors, JavaScript page errors,
  or server-only requests from these tested screens.
- The build artifact was uploaded successfully (artifact ID
  `15101440369`).

The first browser-test attempt used GitHub's Ubuntu 26.04 runner, which
Playwright 1.56.1 did not support. This was an environment compatibility issue,
not an application failure. The isolated workflow was pinned to Ubuntu 24.04;
the complete rerun then passed.

## What this establishes — and what it does not

The app can hydrate from the generated SPA shell on Chromium when served by a
static host with an SPA fallback. The tested Quran, audio-library, and settings
screens did not request server-only endpoints during this probe. This is a
meaningful proof of concept for a packaged WebView client shell.

It does not establish that every app feature is server-independent. Account
flows, Supabase operations, data synchronization, and any route that uses
TanStack server functions still require a compatible server origin. The test
also does not cover Android WebView, offline cold start after installation,
audio playback, background execution, lock-screen controls, or native device
permissions.

The next engineering gate is a focused inventory and test of server-dependent
operations and the app's network-origin strategy, followed by Android WebView
integration only after that contract is clear.


## Server/client boundary inventory — source review

A targeted source review of the route tree, router bootstrap, feature components,
and Supabase integration found the following:

- The app route tree contains ordinary client routes; no API route modules or
  route-level server handlers were present in the inspected route set.
- The inspected route loaders for Quran, memorization, khatma, favorites, and
  reciter details load bundled/local data through the TanStack Query cache.
- The tested Quran, audio-library, and settings routes hydrated from the
  static shell without issuing server-only requests.
- `src/start.ts` still registers global request middleware (error handling and
  CSRF protection) and function middleware that attaches a Supabase session
  bearer token to any TanStack server-function call.
- A Supabase browser client and server-side auth/admin helpers exist in the
  source tree. Their existence is not proof that the current tested screens
  invoke them. The server-side admin helper must remain server-only because it
  uses a service-role key and bypasses RLS.
- The inspected application routes did not declare `createServerFn` or
  `createAPIFileRoute`. This is a bounded source review, not a claim that every
  possible external integration or future feature is server-independent.

### Android hosting contract for the current scope

1. Package the SPA client shell and its generated static assets in the Android
   WebView only after a reproducible production build is established.
2. Keep any future server functions/API routes on a trusted HTTPS server origin;
   never package service-role credentials in the APK or expose them to the
   browser.
3. Keep Supabase publishable configuration client-side only; authenticated
   database access must rely on user sessions and RLS.
4. Keep local Quran, reading position, bookmarks, tasbih, settings, and personal
   recordings local-first as currently designed. Do not silently migrate local
   recordings to cloud storage.
5. Define a strict origin and network policy before adding account sync:
   allow only required API/backend origins, handle offline requests explicitly,
   and test token refresh, session expiry, and logout.
6. Do not add Capacitor or Android native permissions until the WebView client
   build and backend contract have separate passing tests.

The next step is a security-focused backend-origin/authentication contract test
for any operation that actually requires Supabase, then a minimal Android
container spike. This review does not authorize changing the auth model, RLS,
secrets, or user data.


## Public client-bundle boundary test

Run `45787721016` completed successfully on 2026-11-26:

- Scanned 60 public HTML, JavaScript, JSON, and web-manifest files.
- No `SUPABASE_SERVICE_ROLE_KEY` literal, `supabaseAdmin` client, or
  `client.server` module was present in the public output.
- No secret-looking `sb_secret_` key value was present.
- The literal `sb_secret_` prefix used by the client-side key-type helper is
  not itself a credential; the test rejects a value following that prefix,
  not the harmless prefix text.

The same run passed the SSR build, SPA build, six direct Worker route probes,
the static-shell Chromium hydration test, and the output artifact upload.
This check protects the current build output; it does not replace secret
management or a review of future changes to Vite-exposed environment variables.


## Focused client/server source review — 2026-11-26

The following files were reviewed directly on this branch:

- `src/start.ts`
- `src/integrations/supabase/auth-attacher.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/integrations/supabase/client.ts`
- `src/integrations/supabase/client.server.ts`
- `src/routes/__root.tsx`, `index.tsx`, `settings.tsx`, `quran.tsx`,
  `audio.tsx`, `memorization.tsx`, `khatma.tsx`, `favorites.tsx`,
  `adhkar.tsx`, `prayer-times.tsx`, and `qibla.tsx`.

Findings:

1. The inspected app routes do not import the Supabase client, call
   `createServerFn`, or declare server route handlers. Their tested Quran,
   audio, and settings screens use local/bundled data and client-side routing.
2. `src/start.ts` registers a global client function middleware that attaches
   the current Supabase access token to TanStack server-function requests,
   plus server request error handling and CSRF protection for server functions.
3. `src/integrations/supabase/client.ts` is a browser-capable client using
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time,
   with a server-side environment fallback for SSR. It persists the auth
   session through its configured storage adapter and auto-refreshes tokens.
4. `auth-middleware.ts` validates a bearer token with Supabase `getClaims`
   and creates a user-scoped client using the publishable key. The separate
   `client.server.ts` uses `SUPABASE_SERVICE_ROLE_KEY` and bypasses RLS;
   it must remain exclusively server-side.
5. The reviewed route set contains no active use of these auth/server helpers.
   This is a bounded review of the named files, not proof that every file,
   future feature, or external integration is server-independent.

## Android origin and authentication implications

- Do not use an untrusted `file://` origin as the WebView application origin.
  The client shell expects root-relative asset paths such as `/assets/...`.
  The Android packaging stage must define a stable local HTTPS origin (for
  example, via AndroidX WebKit WebViewAssetLoader) or use the trusted hosted
  HTTPS origin, and verify that asset paths resolve correctly.
- Any future TanStack server functions must target a trusted HTTPS server
  origin and preserve the framework's same-origin/CSRF expectations. Do not
  redirect all requests to the static shell: only app document routes should
  receive the SPA fallback; assets and server endpoints must be routed or
  rejected explicitly.
- Supabase browser auth must use only publishable configuration and a user
  session. Never embed a service-role key in Android assets, resources, build
  config, or APK/AAB.
- Before enabling account sync, test session persistence/refresh, expiry,
  logout, offline behavior, CORS/origin allow-lists, and RLS isolation with
  separate test users. The current static-shell browser test is not an auth
  or RLS test.
- Keep the local-first data and personal recording policy unchanged; do not
  upload IndexedDB recordings as part of the Android packaging work.

This source review does not authorize changes to authentication, Supabase
configuration, RLS policies, user data, or production deployment.


## Deep-link refresh regression result

Run `45788437812` completed successfully on 2026-11-26 for test commit
`23720d488839e76da3fcb2769f45300c3e62d3f0`:

- Existing SSR production build: passed.
- Experimental SPA build: passed.
- Public client-bundle boundary scan: passed (60 files, no server-only
  credential/admin markers or secret-looking key value).
- Local generated Worker route smoke test: passed for all six app routes and
  the referenced CSS asset (HTTP 200).
- Chromium static-shell hydration: passed for Quran, audio, and settings.
- New direct deep-link reload assertions: passed for Quran, audio, and settings.
- Client-side navigation, Arabic RTL, local-data recovery gate, same-origin
  assets, and no server-only calls from the tested screens: passed.
- Build artifact uploaded as
  `sakina-android-spa-build-output`, artifact ID `15102001371`.

The reload assertions establish that a document refresh at the tested nested
routes can be served by the static fallback and rehydrated in Chromium. They
remain browser tests, not Android WebView or offline-install tests.

## Android platform implementation reference

The native container should serve packaged web assets through AndroidX
`WebViewAssetLoader` using its reserved HTTPS origin
`https://appassets.androidplatform.net`, rather than enabling broad
`file://` access. This preserves web-like origin behavior and same-origin
asset resolution. The Android WebView implementation must still explicitly
separate local packaged assets from remote trusted API/backend origins.

For background audio, the platform implementation should use one AndroidX
Media3 `MediaSessionService` hosting the ExoPlayer and MediaSession, with the
required media-playback foreground-service declaration and permissions for the
target Android SDK. The existing HTML audio player must not continue as a
second competing playback engine once native playback is active. These are
implementation requirements from Android's official guidance, not features
implemented or tested in this repository yet.
