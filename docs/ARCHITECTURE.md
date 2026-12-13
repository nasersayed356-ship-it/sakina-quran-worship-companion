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
| Cross-device sync, accounts, backups | Supabase backend configuration exists; account UI, auth and sync flows are not implemented | Planned; not active |

## Offline
A production-only service worker is registered using Vite's BASE_URL, including the GitHub Pages repository subpath. It pre-caches the app entry page, manifest, and icons; uses network-first navigation with an offline app-shell fallback; and caches same-origin static assets after successful responses. It deliberately excludes MP3 streams, API/Supabase responses, and personal recordings. This is an app-shell offline foundation, not full offline feature parity. Browser/device acceptance checks remain pending; see `docs/PWA_OFFLINE.md`.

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
