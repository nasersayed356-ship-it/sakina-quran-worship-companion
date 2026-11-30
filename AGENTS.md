## Repository and delivery rules (SAKINA)
- GitHub is the sole approved development and source-of-truth workflow for this project.
- Work on isolated, purpose-specific branches and keep changes reviewable.
- Never merge pull requests, push to `main`, deploy, publish, or modify live services without the user's explicit approval.
- Security audits must remain isolated and read-only unless a narrowly scoped safe code change is explicitly authorized; never change production authentication, authorization, or RLS as part of an audit.
- Do not claim tests, builds, browser checks, device checks, installation, offline behavior, or deployment unless they were actually executed and their results were observed.
- The computer experience is a responsive website with optional PWA installation; Android may install the same web app as a PWA. Do not describe this as a native APK/AAB.
- Identify the real hosting/deployment target before adding platform-specific headers, routing, or asset configuration. Never guess the hosting provider or its configuration format.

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
