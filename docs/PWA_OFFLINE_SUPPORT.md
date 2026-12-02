# PWA Offline Behavior

## Current implementation

The service worker uses the versioned cache `sakina-static-v2`.

- It precaches only the static Arabic `/offline.html` fallback on a best-effort basis.
- Same-origin GET navigations use network-first behavior.
- If a navigation request rejects because the network is unavailable, the worker returns the cached fallback with HTTP 503.
- Dynamic HTML is not cached. Authenticated pages, account data, API responses, Quran content, tafsir, and audio are not added to the offline cache by this change.
- Existing cache rules remain limited to same-origin fingerprinted build assets and the explicit public icon paths.
- Cache Storage failure must not block normal network delivery or service-worker installation.

## User-facing limitation

The fallback page is an outage explanation, not an offline copy of SAKINA. It does not establish that the Quran, recitations, prayer data, account features, or other content are available offline. Those capabilities require separate, explicit download/storage workflows and device testing.

## Required verification before claiming offline readiness

Run these checks on a deployed HTTPS origin, on desktop Chromium and Android Chrome / installed PWA:

1. Install or refresh the service worker while online; confirm `/offline.html` is present in `sakina-static-v2`.
2. Open a normal app route while online; confirm the server response is delivered and is not stored in Cache Storage.
3. Disable network and navigate to a same-origin route; confirm the Arabic fallback appears with HTTP 503.
4. Restore network and retry; confirm the real route loads.
5. Confirm API requests, authenticated responses, and range audio requests are not intercepted by the new navigation fallback.
6. Update the worker from v1 to v2; confirm the new worker activates and the prior `sakina-static-v1` cache is removed only during activation.
7. Repeat after clearing site data and after a failed best-effort cache write.

No deployed-browser, Android, or offline runtime test is implied by this document or by the source changes alone.
