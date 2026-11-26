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
