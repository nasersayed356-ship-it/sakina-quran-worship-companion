# SAKINA PWA offline boundary

## Implemented on the continuation branch

- Registers the service worker only in production, in a secure context, and when the browser supports service workers.
- Derives both the worker URL and scope from Vite's `BASE_URL`, including the GitHub Pages repository subpath.
- Pre-caches the app entry page, web manifest, and installed-app icons.
- Uses network-first navigation with the cached app entry page as the offline fallback.
- Caches same-origin scripts, styles, images, fonts, and workers after a successful response.
- Removes older caches owned by this SAKINA worker during activation.

## Explicit exclusions

- MP3 recitations and other media are not cached. Their source-specific rights and download permissions must be verified first.
- Supabase/API responses are not cached.
- Personal microphone recordings remain in the existing device-local IndexedDB store and are not uploaded by this worker.
- This is an app-shell offline foundation, not a claim that every route or feature works fully offline.

## Acceptance checks still required

- Run the repository test suite and production GitHub Pages build.
- Verify first install, reload, offline launch, deep-link fallback, and update behavior in desktop Chrome and Android Chrome.
- Verify the app does not cache cross-origin audio or API responses.
- Verify a new deployment updates assets without breaking an already-installed app.

No deployment or merge is performed by this change.
