> [!IMPORTANT]
> The canonical project source is the GitHub repository. Work on isolated branches and reviewable pull requests.
> Never force-push or rewrite published history. Keep the main branch stable.
> Do not merge, publish, deploy, roll back, or change production settings without the user's explicit approval.



## Product and delivery constraints
- Canonical repository: `nasersayed356-ship-it/sakina-quran-worship-companion`; do not create a duplicate project or repository.
- Computer experience: responsive website in the browser, with installable PWA support where the browser supports it. Do not describe it as a standalone Windows application.
- Android experience: the same responsive web/PWA experience in a compatible Android browser unless a native Android package is separately approved and implemented. Never claim APK/AAB availability without a built and tested artifact.
- Preserve all existing features, data, routes, Quran content, audio metadata, and user settings when adding functionality. Prefer additive, independently testable changes.
- Treat a feature as complete only after its automated tests, production build, lint/type checks, and applicable desktop/mobile verification pass. Distinguish CI success from physical-device verification.
- Do not claim a release or public deployment merely because a build or Pages artifact succeeded. Verify the deployed URL and its critical flows before announcing availability.
- SAKINA is a standalone Quran and worship companion. Do not mix its scope, data, UI, or implementation with the separate Student Affairs system.
- Keep the product Arabic-first and fully RTL, with the approved emerald, gold, and ivory visual identity.
- Religious content must be source-verified. Never alter Quran text, invent hadith attribution, infer reciter identity, or enable an audio/download source without checking the relevant source and rights.
- Keep personal recordings and sensitive user data local unless the user explicitly approves a clearly described sync flow. Do not send precise location to external services when on-device calculation is available.

## Architecture rules (SAKINA)
- UI is Arabic-first RTL: `<html lang="ar" dir="rtl">`; use logical Tailwind classes (ms/me/ps/pe/start/end), never left/right. Why: RTL correctness.
- Numeric presentation uses explicit Arabic-Indic formatting and NumericInput normalizes input to existing numeric state; never transform stored data or Quran text. Why: consistent digits without calculation or persistence changes.
- Navigation sections and their feature status live in `src/lib/nav.ts`; the shell, home grid and routing test read from it. Why: one source of truth.
- Device-local preferences go through `src/lib/settings.ts` (zod-validated, versioned localStorage key). Why: corrupt or old data must never crash the app.
- Quranic text must only come from a verified, licensed dataset; never generated or retyped. Why: religious accuracy.
- Quran source XML and notices are retained intact; derived JSON is mechanically generated and tested code-point-for-code-point against XML. Why: preserve licensed text and diacritics.
- Reader state uses a separate versioned, Zod-validated device-local store, with coordinates checked against the dataset before restoration. Why: keep settings compatible and prevent invalid verse references.
- Binary audio recordings go to IndexedDB (`src/lib/recordings-db.ts`) with zod-validated metadata; small lists (review items) use versioned zod-validated localStorage. No upload path exists. Why: localStorage is wrong for binary audio, and privacy forbids implicit upload.
- Quran loading uses a lazy bundled data import through the route's Query loader; no runtime external Quran API. Why: remove external-service dependency without claiming full offline boot support.
- Unbuilt sections render `FeaturePlaceholder` with no interactive controls. Why: no fake functionality.
- Personal recordings stay on-device unless the user explicitly consents to upload. Why: privacy.
- See docs/ARCHITECTURE.md for storage split and the Android packaging path.
- Public recitations use a verified bundled MP3Quran catalog and direct user-initiated streaming through a root-scoped audio provider; pause sibling audio elements before playback. Why: route navigation must not recreate the player or allow unintended simultaneous audio.
- Favorites reads the existing Quran reading/bookmark store rather than duplicating saved verses. Why: preserve saved data and keep bookmarks and favorites consistent.
- Custom audio controls expose Arabic labels; local blob URLs are created and revoked in effects. Why: native control language is outside app control and render-time URL allocation leaks resources.
- Prayer times, night thirds and Qibla are computed on-device with the `adhan` library from the saved settings location; Khatma plan and tasbih counts use versioned zod-validated localStorage (`src/lib/worship.ts`). Why: no location leaves the device and no external API is needed.
