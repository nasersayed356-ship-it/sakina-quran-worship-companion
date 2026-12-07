# سَكِينَة — SAKINA Quran & Worship Companion

SAKINA is an Arabic-first Quran and worship companion designed for responsive use in desktop and mobile browsers, with Progressive Web App (PWA) installation where the hosting environment and browser support it.

## Product principles

- Arabic-first interface with right-to-left layout.
- Emerald, gold, and ivory visual identity.
- Preserve verified Quran text and metadata; never generate or alter Quranic text.
- Distinguish verified content, external references, and features that still need review.
- Do not claim audio download or redistribution rights unless the specific recording's license or permission has been verified.
- Keep personal recordings and local worship data under the user's control; do not upload them without explicit consent.
- Avoid fake controls, simulated success states, and unverified feature claims.
- Maintain a clear separation between local browser storage and backend-dependent features.

## Main application areas

The current route structure includes:

- Home
- Quran reader
- Memorization and personal recordings
- Audio library
- Adhkar
- Prayer times
- Qibla
- Qiyam
- Khatma planner
- Calendar
- Favorites
- Settings

A route existing in the codebase does not, by itself, mean every related integration or device capability has been fully verified. Refer to automated checks and hands-on device testing before describing a capability as production-ready.

## Development

The repository uses Bun and the committed lockfile.

```sh
bun install --frozen-lockfile
bun run dev
```

Quality checks:

```sh
bun run test
bun run lint
bun run build
```

The GitHub Actions workflow runs automated tests, ESLint, and the production build. Formatting checks are tracked separately from the ESLint rule set.

## Runtime and hosting

This application is built with TanStack Start and Nitro and produces client, server-side rendering (SSR), and Nitro build outputs.

**GitHub Pages is a static-file host and cannot run the current SSR/server runtime as-is.** The app also currently uses root-scoped manifest and service-worker URLs (for example `/manifest.webmanifest` and `/sw.js`), which do not directly match a GitHub Pages project site served from a subpath.

Do not treat a successful build as a successful deployment. A production host must support the generated server runtime, HTTPS, server-side environment variables, and the required routing behavior. The hosting target and its environment bindings must be configured and tested before publishing.

## Environment and security

Configure runtime environment variables in the chosen hosting provider's secret/environment settings. Never commit service-role credentials, private tokens, passwords, or other secrets.

The Supabase service-role client is server-only and bypasses Row Level Security. It must never be imported into browser code or exposed to users. User-facing database access must follow the project's authenticated/RLS path.

The checked-in local environment file currently contains public Supabase configuration only; keep private credentials out of tracked files and rotate any credential if it is ever exposed.

## PWA and device verification

PWA installation, service-worker updates, offline behavior, browser Back behavior, microphone recording, and notification behavior require hands-on testing on supported desktop browsers and Android devices. A successful CI build does not establish those device-level results.

## Release discipline

- Develop on the assigned feature branch.
- Do not merge, publish, deploy, roll back, or replace the production version without explicit approval.
- Verify the exact commit, automated checks, runtime configuration, and target-host behavior before a release.
- Preserve existing user data and approved functionality when making changes.
