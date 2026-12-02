# SAKINA — Frontend Security & Navigation Review

**Review date:** 2026-12-02  
**Reviewed branch:** `feature/adhan-muezzin-download-library`  
**Reviewed head before this note:** `3c86baa9e5ee55155434ba7fa4efe3abb8b7d783`  
**Status:** Focused source review; not a full security certification or runtime test.

## Scope inspected

The review inspected the current versions of:

- `src/components/AppShell.tsx`
- `src/components/ReciterLibrary.tsx`
- `src/components/RecitationPlayer.tsx`
- `src/components/QuranReader.tsx`
- `src/routes/quran.tsx`
- `src/routes/__root.tsx`
- `src/router.tsx`
- `src/lib/quran.ts`
- `src/lib/recitations.ts`
- `src/server.ts`
- `src/lib/error-page.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/styles.css`, `public/sw.js`, and `public/manifest.webmanifest`
- `package.json` and the repository tree for deployment/header configuration.

This is a focused sample of the application source, not a complete line-by-line scan of all 115 TypeScript/JavaScript source files.

## Findings

### 1. DOM XSS — no confirmed sink in the inspected files

No use of `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval()`, or `new Function()` was found in the inspected application files.

Quran text and reciter names are rendered through normal React text interpolation in the reviewed components. This preserves React's normal text escaping; do not replace it with raw HTML rendering.

### 2. Recitation audio host validation — positive control

`src/lib/recitations.ts` validates the MP3Quran API's server field before using it:

- requires HTTPS;
- rejects embedded credentials, custom ports, query strings, and fragments;
- restricts the hostname to `mp3quran.net` or its subdomains;
- validates surah numbers against the reciter's declared surah list before constructing the MP3 URL.

This is a useful allowlist boundary. Preserve it if the audio catalogue is refactored.

### 3. External links — reviewed examples are explicit

The reviewed Quran attribution links use fixed Tanzil URLs and include `target="_blank"` with `rel="noreferrer"`. The rare-recitation catalogue also contains authored, fixed external references and explanatory rights notes. No user-controlled URL flow was identified in these reviewed components.

A repository-wide link audit is still outstanding.

### 4. Quran route parameters — guarded before display

The route accepts integer `surah` and `ayah` search values. The reader then validates the requested position against the verified 114-surah dataset before applying it. Invalid positions are not used to index or render a surah. The jump and range controls also enforce verse bounds.

### 5. Security response headers / CSP — configuration gap to resolve

The reviewed repository tree contains no `public/_headers`, Wrangler configuration, or other obvious deployment header policy file. The custom server entrypoint currently forwards the TanStack response and creates its own HTML response for catastrophic SSR failures; those custom error responses set only the content type.

This does **not** prove that an upstream hosting layer is not adding headers. The live response must be inspected once the actual deployment endpoint and provider are confirmed.

Do not add a broad CSP blindly. The app currently loads Google Fonts and uses TanStack Start's generated scripts; audio and Supabase also require known network destinations. A strict nonce/hash CSP needs integration with the actual SSR document generation so that the header and generated script/style elements agree. First inventory runtime origins and test a report-only policy, then enforce it after browser verification.

Baseline response headers should be implemented at the confirmed common response boundary and verified on both normal and error responses. Avoid a static `_headers` file until the hosting/runtime path is settled.

### 6. Back navigation — no custom override found in the shell

`AppShell` uses TanStack Router links and does not install a custom `popstate` or global Back handler. The reviewed shell therefore does not appear to hijack browser history. This is preferable to an ad-hoc handler, but it does not prove the Android system Back experience is correct in every state.

Required runtime cases remain:
- navigate Home → Quran → a reciter/library screen, then use browser/Android Back;
- open and close the mobile navigation sheet, then use Back;
- use Back after opening a Quran deep link with `surah` and `ayah` search values;
- verify that Back returns through in-app history rather than unexpectedly exiting the installed PWA;
- verify forward navigation and refresh/deep-link restoration.

## Actions and next gates

1. Complete a repository-wide source scan for unsafe DOM sinks, URL construction, unsafe link attributes, and untrusted data reaching navigation or media elements.
2. Confirm the real hosting/runtime provider and inspect live response headers on success, redirect, and error responses.
3. Inventory all external origins used by fonts, audio, Supabase, and any other integrations.
4. Introduce a report-only CSP only after the nonce/hash integration plan is confirmed; do not ship `unsafe-inline` or `unsafe-eval` as a shortcut.
5. Add baseline security headers at the common server boundary after checking provider compatibility.
6. Run automated route/back-navigation and Android installed-PWA tests before marking navigation as verified.

## Verification limits

No build, lint, unit test, browser automation, Android installation, live HTTP-header check, or deployment was run as part of this source-only review. No production configuration, authentication, RLS, or user data was changed.
