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

The repository currently has no Wrangler configuration and no Cloudflare Vite
adapter. Its Vite configuration delegates to the existing project config package,
which currently supplies Nitro with a Cloudflare target. This is not the same
integration as Cloudflare's current first-party TanStack Start setup.

The supported first-party Workers migration path uses `@cloudflare/vite-plugin`
and Wrangler, removes the Nitro adapter, and requires the TanStack packages to be
aligned to a compatible version. Before changing the build pipeline:

1. Align and lock all relevant `@tanstack/*` package versions together.
2. Replace the existing deployment adapter only after a clean dependency install.
3. Add a reviewed Wrangler configuration and validate local Worker preview.
4. Run build, lint, and the complete test suite; investigate failures before any
   deployment.
5. Configure Cloudflare account ID and API token as protected CI secrets, never
   as committed variables or values in source files.
6. Deploy only to a separate preview Worker first. Production deployment requires
   explicit approval.

No Cloudflare account binding, deployment secret, preview URL, or successful
Worker deployment has been verified in this repository. Therefore no live URL is
claimed here. Android packaging is a separate future deliverable and is not
produced by publishing the web Worker.
