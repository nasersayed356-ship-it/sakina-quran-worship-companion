# SAKINA — Architecture

## Stack
TanStack Start (React 19, SSR) + Tailwind v4. Arabic-first RTL. Installable web app (manifest).

## Data storage
| Data | Where | Status |
|---|---|---|
| Settings (theme, font sizes, calc method, madhab, location, Hijri adjust) | localStorage `sakina.settings.v1` | Done |
| Voice recordings | IndexedDB on device; upload only with explicit consent | Phase 2 |
| Khatma progress, adhkar counters, favorites | IndexedDB on device | Later |
| Quran text | Bundled verified dataset (Tanzil / KFGQPC), checksum-verified | Needs dataset + license |
| Recitation audio | Licensed external source (EveryAyah / Quran.com) | Needs licensed source |
| Cross-device sync, accounts, backups | Backend (Lovable Cloud) | Optional, later |

## Offline
Phase 1 ships manifest-only installability. No service worker yet: a guarded,
build-generated worker (vite-plugin-pwa, NetworkFirst for pages, never in preview)
will be added once there is cacheable content, and will only cache app assets and
content whose license permits offline storage.

## Android path (not yet built — no APK/AAB exists)
1. Trusted Web Activity (Bubblewrap) wrapping the published PWA — fastest; needs
   assetlinks.json on the domain and a Play signing key.
2. Capacitor — needed for reliable background adhan notifications, background
   audio, and native compass/sensors. Requires a static/SPA build target and native plugins.
