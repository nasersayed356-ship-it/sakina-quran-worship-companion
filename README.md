# سَكِينَة — SAKINA Quran & Worship Companion

SAKINA is an Arabic-first Quran and worship companion. The project is maintained in this GitHub repository; this repository is the source of truth for application code and reviewed changes.

## Product direction

- **Desktop:** a complete responsive website used in a web browser. It is not a Windows desktop executable.
- **Android (current status):** the repository currently contains a browser-based web/PWA implementation and a PWA manifest. The reviewed tree contains no native Android project, Gradle build, Capacitor/Expo wrapper, or verified APK/AAB artifact. Installing the PWA from a supported Android browser is not the same as delivering a native Android app. Native packaging, device integrations, store readiness, and Android-specific back-navigation remain unverified and require a separately reviewed implementation and real-device tests.
- **Shared experience:** desktop web and Android feature parity is a product requirement, not a claim that parity has already been achieved. Keep navigation, user-facing features, and data behavior consistent wherever technically appropriate, and verify each platform independently.
- **Language and layout:** Arabic-first, right-to-left by default.
- **Visual identity:** emerald green, gold, and warm ivory, including accessible light and dark themes.
- **Content integrity:** Quran text, hadith, adhkar, recitation attribution, and religious references must come from verified sources. Never generate, reconstruct, silently normalize, or alter Quran text. Document provenance and usage rights for audio and downloadable materials.
- **Privacy:** keep personal recordings local by default. Do not upload recordings, enable cloud synchronization, or change authentication and row-level security policies without explicit review and approval.
- **Honest feature status:** distinguish working features from partial, planned, blocked, and externally dependent features. Never add fake controls or report unrun tests as passing.

## Engineering safeguards

1. Preserve the existing project, history, data, and integrations. Do not create a duplicate project or repository.
2. Make changes on focused feature or fix branches and open pull requests for review.
3. Do not merge to `main`, deploy, publish, alter production services, or change authentication/database security policies without explicit approval.
4. Keep security audits read-only unless a separately approved remediation branch is requested. Do not enable automatic pushes for audit work.
5. Review each change for regressions, accessibility, Arabic RTL behavior, responsive layouts, performance, and security.
6. Test desktop browsers and Android devices separately. Clearly report which environments were actually tested.
7. Protect Quran data and existing user data. Any content or schema migration requires a verified plan and a safe rollback path.

## Current implementation notes

The repository contains the application source, Quran dataset and source/license documentation, prayer and Qibla functionality, local settings and reading-position storage, audio catalog/player, and the PWA manifest. Individual screens and content catalogs may still be partial; consult their in-app status and the relevant tests before treating a feature as complete.

The audio catalog's surah index does not prove that every remote audio file is available or that its quality and rights have been verified. Do not infer availability from a generated URL alone.

## Development

The project uses Bun and the committed `bun.lock` lockfile.

```sh
bun install --frozen-lockfile
bun run dev
```

Available checks:

```sh
bun run build
bun run lint
bun run test
```

Run checks before requesting review and report their actual results. A GitHub Actions workflow is being reviewed separately; its presence alone is not evidence that a build or test run passed.

## Environment configuration

Configure the required Supabase project URL and publishable key in the local environment using the project's expected variable names. Never commit service-role keys, database passwords, access tokens, or other secrets. Publishable client keys are not substitutes for correct database row-level security.

## Change reporting

Every pull request should state:
- What changed and why.
- Files and user-visible behavior affected.
- Tests actually run and their results.
- Known limitations, external dependencies, and risks.
- Whether any data, schema, authentication, permissions, or deployment behavior changed.

No release or deployment should be claimed until it has been performed and independently verified.
