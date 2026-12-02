# SAKINA — Architecture

## Stack
TanStack Start (React 19, SSR) + Tailwind v4. Arabic-first RTL. Installable web app (manifest).

## Data storage
| Data | Where | Status |
|---|---|---|
| Settings (theme, font sizes, calc method, madhab, location, Hijri adjust) | localStorage `sakina.settings.v1` | Done |
| Voice recordings (metadata + audio blobs) | IndexedDB `sakina.memorization.v1`, on device only; no upload path exists | Done |
| Memorization review list | localStorage `sakina.memorization.review.v1`, zod-validated | Done |
| Favorites | Reads the Quran bookmark store (no duplicate storage) | Done |
| Quran text and surah metadata | Bundled Tanzil Uthmani 1.1 + official metadata, checksum-verified; see QURAN_SOURCE.md | Done |
| Quran bookmarks and reading position | localStorage `sakina.quran.reading.v1`, validated against Quran dataset | Done |
| Recitation audio | Streamed from MP3Quran.net (18 verified reciters); see AUDIO_SOURCE.md | Done; no download/offline |
| Cross-device sync, accounts, backups | Backend (Lovable Cloud) | Optional, later |

## Offline and PWA
The app includes `public/manifest.webmanifest` and registers `public/sw.js` only
in production. The current service worker caches a limited set of same-origin
static assets: content-hashed build assets and the listed PNG icons. Hashed assets
use cache-first; icons use network-first with a cached fallback. Cache entries are
bounded, and responses marked private or no-store are not cached.

This is not full offline support: the worker does not cache navigation documents,
server-rendered routes, Quran datasets as an offline boot package, or streamed
recitation audio. A cold start or reload without connectivity is therefore not
guaranteed. Do not describe the app as fully offline until route-level offline
fallback, required data availability, and real browser/device offline tests have
been implemented and passed.

## Android path (not yet built — no APK/AAB exists)
1. Trusted Web Activity (Bubblewrap) wrapping the published PWA — fastest; needs
   assetlinks.json on the domain and a Play signing key.
2. Capacitor — needed for reliable background adhan notifications, background
   audio, and native compass/sensors. Requires a static/SPA build target and native plugins.

## Phase 4 services (2026-10-30)
| Data | Where | Status |
|---|---|---|
| Prayer times, Qiyam night thirds, Qibla bearing | Computed on device (`adhan`, MIT) from saved location | Done; no background adhan/notifications on web |
| Compass heading | DeviceOrientation API, user-initiated permission | Untested on a physical phone |
| Khatma plan + progress | localStorage `sakina.khatma.v1` | Done |
| Tasbih counters | localStorage `sakina.tasbih.v1` | Done; morning/evening adhkar await a verified dataset (e.g. Hisn al-Muslim) |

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

The inspected branch has no checked-in `.github/workflows` directory, so it has
no branch-local CI workflow definition at this revision. The recent failed CI
runs visible in repository history belong to a different branch and must not be
reported as failures of this branch.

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
