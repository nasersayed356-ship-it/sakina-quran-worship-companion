# Cloudflare Workers deployment readiness

This document records the runtime checks required before SAKINA can be deployed. It is a preparation checklist, not a deployment configuration or approval to publish.

## What the repository currently builds

The production build emits a Nitro server entry at `.output/server/index.mjs` and public assets under `.output/public`. The application uses TanStack Start SSR; publishing only the public directory would omit the server runtime and is not a supported deployment of the current application.

The generated configuration was inspected from successful CI run 47895081363 (artifact `cloudflare-generated-runtime-config`). It contains:

- `compatibility_date: 2026-12-07`
- `main: index.mjs`
- `assets.binding: ASSETS` and `assets.directory: ../public`
- `no_bundle: true`
- `compatibility_flags: ["nodejs_compat"]`

The artifact contained only this generated configuration file and no application secrets. Its compatibility date is later than Cloudflare's 2026-08-04 Node.js compatibility default date. The explicit `nodejs_compat` flag is redundant for that date but is accepted; it should not be removed as an unrelated cleanup before runtime validation.

Do not replace or override Nitro's generated configuration based on assumptions. Reinspect it whenever the build toolchain or Nitro preset changes.

## Required runtime environment

The server-side Supabase integration reads these names at request time:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Configure them in the hosting provider's runtime environment. The service-role key must be stored as a secret and must never be added to a tracked file, client-side variable, build artifact, or browser bundle. It bypasses Row Level Security and is only for trusted server-side operations.

Do not copy values from a developer's local environment into production automatically. Confirm the intended Supabase project and permissions before setting production values.

## Cloudflare compatibility requirements to verify

The current server integration accesses runtime values through `process.env`. Cloudflare documents that this requires Node.js compatibility and automatic process-environment population. Before deploying, verify the generated Worker configuration has a compatible date and flags:

- Use a compatibility date on or after `2026-08-04`, or explicitly configure the required Node.js compatibility flags if an earlier date is intentionally selected.
- The inspected compatibility date (2026-12-07) is later than Cloudflare's 2025-04-01 default for `nodejs_compat_populate_process_env`; with Node.js compatibility enabled, Cloudflare documents that runtime variables and secrets are exposed through `process.env`. Verify this in a real preview request rather than treating configuration inspection as runtime proof.
- The generated configuration contains no `vars` or secret bindings. Add `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` through the hosting provider's runtime settings. Store the service-role key only as a secret.
- Confirm runtime secrets and text bindings are available to the Worker during the request lifecycle.
- Confirm no secret is read at module initialization or exposed through client-side imports.

References:
- https://developers.cloudflare.com/workers/configuration/compatibility-flags/
- https://developers.cloudflare.com/workers/configuration/environment-variables/
- https://nitro.build/deploy/providers/cloudflare

## Latest CI build and performance observations (2026-12-07)

The latest branch-head workflow run `47895763819` completed successfully on commit `7e507c636234425fb8b94153b8eef0c3567b1a8d`:

- Vitest: 15 test files passed; 222 tests passed.
- ESLint: completed with 8 existing `react-refresh/only-export-components` warnings. The workflow intentionally disables the Prettier ESLint rule, so this run is not evidence of Prettier compliance.
- Production client and SSR builds: completed.
- The client build still reports a chunk-size warning. The largest emitted client assets in this run were `index-DHc8QYGo.js` at 594.24 kB (173.54 kB gzip), `ReciterLibrary-B_Jf9ZeD.js` at 283.72 kB (50.45 kB gzip), and `types-Dot4ANvl.js` at 91.49 kB (24.22 kB gzip).
- The SSR output includes a Quran route chunk of 1,647.13 kB (302.84 kB gzip). The Quran route intentionally imports the licensed Tanzil data as a separate dynamic module and validates it before rendering. Preserve exact Quran text and validation behavior; any future chunking or loading change must prove byte-for-byte text integrity and verify that the Mushaf remains usable offline according to the documented offline limits.

Performance follow-up: inspect the initial client dependency graph and route-level imports to determine why the main client entry remains above 500 kB, then make a targeted code-splitting change only if route navigation, SSR hydration, audio playback, and offline behavior remain correct. Do not simply raise the chunk warning threshold to silence the warning.

These measurements are CI build evidence, not browser performance measurements. No real-device Lighthouse, slow-network, Android install, or offline-relaunch test has been completed.

## Authentication and data-layer audit (repository inspection)

The current source has a browser-side Supabase client and a server-side auth middleware:

- `src/start.ts` registers `attachSupabaseAuth` as global function middleware and enables CSRF middleware for server functions.
- `src/integrations/supabase/auth-attacher.ts` attaches the current access token to server-function requests when a session exists.
- `src/integrations/supabase/auth-middleware.ts` validates a supplied bearer token using Supabase `auth.getClaims` and returns the verified subject/claims in middleware context.
- The auth-verification middleware is not registered globally in `src/start.ts`; any future protected server function must explicitly apply it or another reviewed authorization layer. A token being attached by the client is not proof that a server operation is protected.
- The inspected repository tree contains no Supabase SQL migrations or Edge Function source, and `src/integrations/supabase/types.ts` currently declares no public tables, views, or functions. Consequently, actual RLS policies, ownership rules, and data-sync behavior cannot be audited or claimed as verified from this repository snapshot.
- `src/integrations/supabase/client.server.ts` exposes a service-role client through a server-only module. It bypasses RLS and must remain limited to explicitly authorized administrative operations; do not import it from route components, client modules, or unprotected server functions.
- `src/integrations/supabase/cron-auth.ts` expects `LOVABLE_CRON_SECRET` and optionally `LOVABLE_CRON_SECRET_PREVIOUS`; configure these only if a deployed cron endpoint actually requires them. Do not create placeholder secrets or expose them to the client.
- The generated preview auth storage contains preview-host-specific postMessage logic and falls back to localStorage. The production domain should be verified to use only the expected browser storage path; do not rely on editor/preview session brokering in production.

Before any user-data or admin operation is enabled in preview, inventory every server function and its middleware, confirm JWT validation and per-user authorization, inspect the actual Supabase schema and RLS policies in the intended project, and test cross-user access denial. No production database schema or RLS policy has been changed by this audit.

## Release gates

Do not deploy until all of the following are verified:

1. The exact generated Wrangler configuration and Nitro preset are reviewed.
2. Runtime environment names and secret bindings are configured without exposing secret values.
3. A preview deployment starts and serves SSR routes, not just static assets.
4. Supabase sign-in, token validation, RLS-protected user data, and any admin-only server operation are tested against the intended project.
5. Security headers, CSP report-only findings, redirects, error handling, and asset paths are checked on the preview origin.
6. PWA install, service-worker update, offline behavior, browser Back behavior, and Android behavior are tested on real supported devices.
7. The preview commit and test results are reviewed before a separate explicit production-release approval.

A successful CI build does not prove that runtime bindings, authentication, PWA behavior, or deployment work. No deployment is performed by this checklist.
## Route-loading inspection (2026-12-07)

A source-level inspection was performed after successful quality workflow run 47896422360 on commit 5ca9b5ef3b2e5632150a907d37b5f4f91ae2c4ac:

- src/routeTree.gen.ts is generated by TanStack Router and currently imports every file route directly (index, adhkar, audio, calendar, favorites, khatma, memorization, prayer-times, qibla, qiyam, quran, and settings, plus the nested reciter route). It explicitly warns that manual edits are overwritten. Do not hand-edit this generated file.
- src/routes/quran.tsx and src/routes/memorization.tsx already dynamically import the same Quran JSON through a validated React Query loader. Keep the shared query key, validation call, licensed text bytes, and error/pending behavior intact.
- src/routes/audio.tsx statically references ReciterLibrary; the root route also mounts RecitationProvider globally. Any attempt to defer audio UI must preserve the persistent playback context across route navigation and must not stop or reset an active track when the user leaves the library.
- src/routes/settings.tsx is a comparatively large route module (about 25 kB of source). Its backup/restore, settings, and location workflows must remain functional if it becomes a lazy route.
- src/router.tsx consumes the generated route tree directly. The repository's build configuration is wrapped by the installed TanStack Start config package, so the supported route-code-splitting convention and generated output must be confirmed from the installed toolchain before changing route declarations.

No source-code change was made during this inspection. The next safe optimization step is to confirm the installed TanStack Router generator's supported lazy-route convention, then split one non-critical route first (preferably Settings) on the feature branch. Validate generated route types, SSR hydration, direct deep links, Back navigation, and all existing tests/builds before considering further routes. Do not move Quran text into the initial bundle or alter its source/validation. Do not change the chunk warning threshold.
## Settings route split experiment (2026-12-08)

Commit b72994ef3583e31c33e2a3a7263f2ced2a8fbfbe moved the Settings route component into the conventional TanStack file-based lazy route module (settings.lazy.tsx), leaving route head metadata in settings.tsx. The source files were verified after commit; the lazy module retains the existing settings, location, backup, restore, and storage-persistence implementation.

Quality workflow run 48009422261 completed successfully on this commit:
- Vitest: 15 test files passed; 222 tests passed.
- ESLint completed successfully.
- Production client and SSR builds completed successfully.
- The generated output contains a distinct settings.lazy client chunk at 25.04 kB (7.96 kB gzip), and a corresponding SSR chunk at 42.33 kB (10.26 kB gzip).

Performance interpretation: the previous successful build emitted a settings chunk at 25.07 kB (7.96 kB gzip) already, so the new file-based lazy route does not demonstrate a meaningful reduction in the Settings component payload. More importantly, the main client entry changed from 594.24 kB (173.54 kB gzip) in run 47896422360 to 656.75 kB (193.97 kB gzip) in run 48009422261. These builds are not sufficient to attribute the entire increase to this two-file route change, but they do not demonstrate a net initial-bundle improvement. Keep the chunk-size warning visible; do not claim this experiment improved initial load. Before any further route-splitting change, inspect the generated route manifest and dependency/chunk graph and establish a reproducible baseline. No real-browser performance or navigation test was run by CI.

Workflow: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/48009422261


## Shared-shell and bundle comparison follow-up (2026-12-08)

A further source and CI-log inspection was completed against branch-head commit `abcb9cd4e2cbbd786e794027f8d1b17693e2dab8` (quality workflow run `48009722951`):

- The root route mounts `SettingsProvider`, `RecitationProvider`, `AppShell`, and the toast host. These are shared application-shell dependencies, not route-only UI. The persistent recitation provider owns the audio element and playback state across route navigation; do not move it into the Audio route or otherwise unmount it during navigation.
- `RecitationProvider` already lazy-loads `RecitationDock` and dynamically imports the Quran JSON only after a track is selected. Preserve this behavior and the synchronous user-gesture call to `audio.play()`, which is explicitly needed for Android playback compatibility.
- The generated route tree imports each route configuration statically, while the build emits separate route/component chunks. The generated file is tool-owned and must not be edited manually.
- Comparing client asset lists for runs `47896422360` and `48009722951` shows several prior chunks (including `RecitationPlayer`, `slider`, `es2015`, and `lazyRouteComponent`) no longer emitted under those names, while the main entry grew from 594.24 kB (173.54 kB gzip) to 656.75 kB (193.97 kB gzip). This indicates changed chunk grouping/output naming, but the available logs do not provide a module-level attribution. Do not claim that a particular dependency caused the full increase.
- The latest workflow completed successfully: 15 test files and 222 tests passed; ESLint and production client/SSR builds passed. The emitted Quran data asset remains 1,465.63 kB (293.06 kB gzip), separate from the main client entry.
- No module-visualizer report, browser trace, Lighthouse run, device test, or offline-relaunch test is available from this workflow. Therefore no code-splitting change is justified from this evidence alone.

Decision: retain the persistent audio provider and current route behavior; do not add speculative manual chunk rules or raise the chunk warning threshold. A future diagnostic should use a supported module-level build analysis tool and a reproducible browser measurement before any optimization is accepted. No application source, Quran data, authentication, or database policy was changed in this follow-up.


## Recitation dock lazy-loading follow-up (2026-12-08)

The subsequent audio optimization commits `c1214f6`, `556c9c9`, `a855bd6`, `110281a`, and `ed13bf5` extracted the dock UI into `src/components/RecitationDock.tsx` and lazy-load it from the persistent `RecitationProvider`.

Review findings:
- The provider, audio element, track state, source validation, playback event guards, and synchronous user-gesture playback remain in the root-mounted `RecitationPlayer`. The extracted dock receives state and callbacks; it does not own or recreate the audio element. This preserves the intended cross-route playback lifecycle at source level.
- The dock's client chunk is 3.91 kB (1.67 kB gzip). The latest client entry is 640.53 kB (189.04 kB gzip), compared with 656.75 kB (193.97 kB gzip) before this extraction. This is a modest measured reduction in the main entry, not a return to the earlier 594.24 kB baseline. The chunk-size warning remains and must not be hidden.
- Two intermediate CI runs failed because source-text tests still expected dock controls and lifecycle handlers to remain in `RecitationPlayer.tsx` after extraction. The tests were then adjusted to follow the new lazy boundary while retaining assertions for source-staleness guards and persistent provider placement.
- The subsequent quality run `48015509032` passed; the documentation-only follow-up run `48016715144` also passed. Latest verified result: 15 test files and 222 tests passed, ESLint completed with 8 warnings and no errors, and production client/SSR builds completed.
- These tests inspect source and build output; they do not simulate actual audio playback on Android, navigation during playback, network loss/recovery, or browser media event ordering. Those still require browser/device verification.

Decision: retain the extracted dock as a cautious client-bundle optimization, subject to real-browser playback and navigation checks. Do not move `RecitationProvider` out of the root route, and do not treat CI success as proof of Android playback or offline support.


## Server-function and authorization inventory follow-up (2026-12-08)

A targeted repository search and route-source inspection was completed on branch head `824b88c2027fa79e050fe7dbf039ad0341399778`:

- The inspected application route modules contain no `createServerFn` declarations, and repository code search returned no usages of `createServerFn` or `requireSupabaseAuth`.
- `attachSupabaseAuth` is registered globally as a function middleware, so it forwards an existing browser session token. This does not itself validate the token or authorize an operation.
- `requireSupabaseAuth` validates a bearer token with Supabase `getClaims`, but it is not currently registered globally and no call sites were found in the inspected branch. Do not describe the application as having verified protected server functions.
- The server-only service-role client exists in source, but no route/server-function call site was found in the targeted search. Keep it unused until a concrete administrative requirement is defined and protected by explicit authorization.
- No Supabase migrations or generated public table definitions were found in the earlier repository inventory. Therefore account-based cloud synchronization, per-user database ownership, and RLS enforcement remain unimplemented or unverifiable from this repository snapshot. The current backup/restore work is local-device backup functionality; it is not cross-device synchronization.

Decision: do not add speculative server endpoints or enable service-role operations merely to make the app appear cloud-connected. Before implementing cross-device sync, define the exact user-owned data model, create reviewed migrations and RLS policies in a non-production project, add server/client operations with verified identity and ownership checks, and test that one user cannot read or mutate another user's records. Keep local-only workflows functional when signed out or offline.
