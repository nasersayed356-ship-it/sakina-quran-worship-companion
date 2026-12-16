# SAKINA — Architecture

## Stack
TanStack Start (React 19, SSR) + Tailwind v4. Arabic-first RTL. Installable web app (manifest).

## Data storage

| Data | Where | Status |
|---|---|---|
| Settings (including prayer calculation preferences and saved location) | localStorage `sakina.settings.v1` | Local persistence implemented |
| Quran bookmarks and reading position | localStorage `sakina.quran.reading.v1` | Local persistence with Quran-aware validation |
| Khatma plan and tasbih counters | localStorage `sakina.khatma.v1`, `sakina.tasbih.v1` | Local persistence |
| Waking-adhkar completion progress | localStorage `sakina.adhkar.waking.v1` | Local persistence; current in-app collection is limited |
| Morning/evening adhkar progress | localStorage `sakina.adhkar.daily.v1` | Validated per-day/per-period history; included in encrypted backup; content collection remains partial |
| Quran study notes | localStorage `sakina.quran.notes.v1` | Verse-keyed notes with strict validation; included in encrypted backup; corrupt data blocks writes |
| Memorization review list | localStorage `sakina.memorization.review.v1` | Local persistence with schema validation |
| Personal voice recordings | IndexedDB `sakina.memorization.v1` | Audio blobs and metadata remain on this device |
| Favorites | Derived from the Quran bookmark store | No duplicate favorites store |
| Quran text and surah metadata | Bundled Tanzil Uthmani 1.1 and verified metadata | See `QURAN_SOURCE.md`; do not alter without source verification |
| Public recitation audio | Streamed from the configured provider catalogue | No general offline audio download is implemented |
| Encrypted local backup | Settings export/import; AES-GCM encrypted file | Covers the declared app-owned keys and personal recordings listed in `LOCAL_BACKUP.md`; a complete app-wide storage inventory remains a release check |
| Accounts and cross-device synchronization | Not currently implemented as a complete user sync service | Do not imply cloud sync or automatic device-to-device transfer |

## Offline and PWA

The app has a web manifest and a production-only service worker. The worker precaches
a standalone Arabic offline explanation page, uses network-first handling for
same-origin navigations, and returns that fallback with HTTP 503 only when the
navigation fails at the network layer. It caches a bounded set of same-origin
fingerprinted build assets and approved public icons, retains a limited number of
previous asset-cache generations for older open tabs, and supports a user-approved
service-worker update flow.

This is **not full offline SAKINA**. The fallback page is not an application shell;
server-rendered routes, Quran data as a complete offline boot package, API/account
data, tafsir, and streamed recitations are not guaranteed offline. The static cache
must not be treated as a user-controlled audio download store. See
`PWA_OFFLINE_SUPPORT.md` and `OFFLINE_AUDIO_READINESS.md`.

The manifest and service-worker behavior have automated tests, including simulated
cache lifecycle and network-failure cases. These tests do not replace real browser
verification. Desktop Chromium and physical Android Chrome / installed-PWA checks
for installation, update, cold start, storage persistence, and offline recovery
remain release gates.

## Computer and Android access

SAKINA is a responsive browser application and can be offered for installation as
a PWA on supported desktop browsers and Android Chrome. This does not mean a native
Windows application or a signed Android APK/AAB exists. No native package is
claimed by this repository. Background adhan notifications, guaranteed background
audio, and native sensor behavior require separate platform capability work and
physical-device validation.

## Phase 4 worship services

| Feature | Implementation | Status |
|---|---|---|
| Prayer times and Qiyam night thirds | Computed on device with the selected calculation settings and saved location | Implemented; background adhan is not guaranteed by the web app |
| Qibla bearing | Computed on device | Implemented |
| Compass heading | DeviceOrientation API with user-initiated permission | Physical-device behavior still requires validation |
| Khatma plan and progress | localStorage `sakina.khatma.v1` | Local persistence |
| Tasbih counters | localStorage `sakina.tasbih.v1` | Local persistence |
| Adhkar collection | Waking adhkar, a sourced morning/evening starter set, and the post-prayer 99+1 sequence | Partial; do not label the full Hisn al-Muslim collection complete |

## Deployment readiness (reviewed 2026-12-02)

The repository uses Vite and TanStack Start with a custom `src/server.ts`
entrypoint. That entrypoint wraps the TanStack server entry and normalizes
catastrophic SSR failures into the app's Arabic HTML error page. Preserve this
wrapper during any platform migration; do not replace it with a bare default
entrypoint. A Cloudflare Wrangler configuration should point `main` to
`src/server.ts`, then validate the wrapper in the Workers runtime.

The current Vite configuration delegates plugin composition to the project's
existing Vite configuration package. It does not explicitly declare the
first-party Cloudflare Vite plugin or a Wrangler configuration. The current
package versions are not aligned: `@tanstack/react-start` is 1.168.60,
`@tanstack/react-router` is 1.170.41, and `@tanstack/router-plugin` is
1.168.42. Cloudflare's TanStack Start migration guide requires all
`@tanstack/*` packages to be aligned before migration. Do not guess a version
or hand-edit the lockfile; resolve and install a compatible set with Bun, then
review the generated lockfile as a separate change.

The committed `bun.lock` contains package tarball URLs pointing to a
project-specific package mirror. Before relying on a clean external CI runner,
verify that the runner can access every required package source, or migrate the
lockfile to a reachable registry without changing resolved package versions
unnecessarily.

The app's Supabase client currently reads `process.env` during SSR and also
uses Vite-exposed public environment values in the browser. A Workers migration
must explicitly map the required Supabase URL and publishable key into the
Worker runtime without exposing any server-only secret. The tracked environment
file was inspected by key names only; no values are reproduced here. Do not
commit secrets or copy the tracked environment file into deployment settings
without a separate secret classification review.

This repository now has branch-triggered GitHub Actions quality checks.
For release decisions, inspect the run attached to the exact head SHA being
reviewed; a successful run on another branch or an earlier commit does not
validate the current change.

The repository currently has no Wrangler configuration and no explicit
Cloudflare Vite plugin setup. Before changing the build pipeline:

1. Align all relevant `@tanstack/*` package versions using Bun and preserve a
   reviewed lockfile; do not manually edit `bun.lock`.
2. Replace the current adapter only after confirming the package's hidden Vite
   plugin composition and the custom `src/server.ts` entrypoint behavior.
3. Add a reviewed Wrangler configuration whose `main` points to
   `src/server.ts`, plus the supported Cloudflare Vite plugin setup.
4. Verify SSR, CSRF middleware, Supabase auth attachment, server functions,
   static assets, and the custom error response under the Workers runtime.
5. Run a clean dependency install, build, lint, and the full test suite; record
   failures and resolve them before deployment.
6. Configure only the required Cloudflare account credentials and runtime
   variables as protected secrets or variables; never store secret values in
   source files.
7. Deploy only to a separate preview Worker first. Production deployment and
   DNS changes require explicit approval.

No Cloudflare account binding, deployment secret, preview URL, or successful
Worker deployment has been verified in this repository. No live URL is claimed.
Android packaging is a separate future deliverable and is not produced by
publishing the web Worker.

## Workers runtime and environment audit (2026-12-02)

A source review confirmed that the application reads runtime configuration through
`process.env` in the browser-safe Supabase client, the server auth middleware,
the server-only admin client, and the scheduled-request authenticator. The
server-only Supabase admin client reads `SUPABASE_SERVICE_ROLE_KEY`; it bypasses
RLS and must remain isolated to trusted server handlers. The cron authenticator
reads `LOVABLE_CRON_SECRET` and optionally `LOVABLE_CRON_SECRET_PREVIOUS`,
and dynamically imports `node:crypto` for SHA-256 and timing-safe comparison.
These values must be configured as protected Worker secrets, never as Vite
public variables or plaintext `vars`.

Cloudflare documents `process.env` population for Workers with Node.js
compatibility and a compatibility date on or after 2025-04-01. Node.js
compatibility is enabled by default for dates on or after 2026-08-04, and
`node:crypto` is supported in that runtime. The eventual Worker configuration
must therefore choose a current compatibility date and verify runtime bindings
for `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
and the cron secret(s), as applicable. Public `VITE_*` values must contain
only browser-safe configuration. This compatibility information does not
replace an actual Workers preview test.

The tracked root `.env` file was inspected without displaying values. Its
variable names are limited to the Supabase project identifier, URL, and
publishable key (including their `VITE_*` equivalents); no service-role,
cron, token, password, or private-key variable name was present. However,
`.env` is tracked in Git and the previous ignore rules did not cover general
`.env.*` files. The ignore rules now cover local `.env` and `.dev.vars`
files while allowing explicitly named example templates. **Because the root
`.env` is already tracked, ignore rules do not untrack it**; removing it from
version control and replacing it with a safe example template remains a
separate change requiring review.

The presence of `client.server.ts` and `cron-auth.ts` establishes additional
runtime dependencies that must be tested before migration. Their actual route
usage and server-only import boundaries still need a dedicated call-site audit;
no claim is made here that those handlers have passed a Workers test.

## Custom entrypoint and migration constraints (2026-12-02)

The custom `src/server.ts` is not a generic TanStack server entrypoint: it
dynamically imports the TanStack server handler, wraps its `fetch`, captures
and normalizes h3-swallowed catastrophic SSR failures, and returns the app's
Arabic fallback HTML. It exports a Worker-shaped default object with
`fetch(request, env, ctx)`. Keep this wrapper as the Worker entrypoint unless
a deliberate, tested replacement preserves the same error behavior. Cloudflare's
standard TanStack example uses `@tanstack/react-start/server-entry` directly;
the custom wrapper is a project-specific reason to use a custom `main`, not a
reason to blindly adopt the standard example. Do not change the existing
`tanstackStart.server.entry = "server"` configuration until the wrapper
package's behavior and generated output have been inspected.

The current `vite.config.ts` delegates plugin creation to
`@lovable.dev/vite-tanstack-config` 2.26.5. Its documented composition includes
TanStack Start, React, Tailwind, path aliases, Nitro (with a Cloudflare default
target), and additional development plugins. Cloudflare's current migration
guide instead requires the first-party `@cloudflare/vite-plugin` and removal
of the Nitro adapter. Since the adapter is hidden inside the wrapper, a safe
migration must first identify a supported way to disable/replace that adapter
without duplicating TanStack/React/Tailwind plugins. Do not add a second
`cloudflare()` or `tanstackStart()` plugin on top of the wrapper.

The project does not currently define Cloudflare's generated Worker types:
`tsconfig.json` includes source and Vite/Vitest files but not
`worker-configuration.d.ts`. After adding a reviewed Wrangler configuration,
run `wrangler types` and include the generated type file only if the chosen
Cloudflare integration requires it. The package scripts currently contain
`dev`, `build`, `build:dev`, `preview`, `lint`, and tests, but no Wrangler
type-generation or deploy script. Do not add a deploy script that could be
mistakenly run against production before preview validation and approval.

The package name is currently `tanstack_start_ts`, not the repository name.
If a Worker configuration is eventually added, use a reviewed stable Worker
name based on the repository identity, not the package's starter-template name.

The Bun configuration enforces a 24-hour minimum release age for new packages,
with a small explicit exception list. Do not bypass this supply-chain guard or
add packages to its exception list merely to speed up the migration; first
verify package publication age and resolve dependencies through Bun.

A focused source inspection found the admin Supabase client and cron authenticator
modules, but no references to `supabaseAdmin` or `authenticateCronRequest`
in the current route files, and no Supabase Edge Function directory in the
repository tree. Treat those modules as dormant/generated until a full
server-call-site review proves otherwise. The root `.env` does not define
`SUPABASE_SERVICE_ROLE_KEY` or cron secrets; do not assume those admin/cron
paths are currently configured or operational.

Cloudflare's current guide says to use `@tanstack/react-start/server-entry`
for the standard case, and to use a custom entrypoint when custom server
behavior or scheduled handlers are needed. It also instructs projects to
align the relevant `@tanstack/*` framework packages and to test through the
Workers runtime. This repository's wrapper-owned Nitro adapter, custom error
wrapper, and package-version mismatch make a controlled migration necessary;
no build or Workers preview has yet been run.
