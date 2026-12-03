# PWA Offline Behavior

## Current implementation

The service worker uses the versioned cache `sakina-static-v3` and retains up to two previous cache generations for old open tabs.

- It precaches only the static Arabic `/offline.html` fallback on a best-effort basis.
- Same-origin GET navigations use network-first behavior.
- If a navigation request rejects because the network is unavailable, the worker returns the cached fallback with HTTP 503.
- Dynamic HTML is not cached. Authenticated pages, account data, API responses, Quran content, tafsir, and audio are not added to the offline cache by this change.
- Existing cache rules remain limited to same-origin fingerprinted build assets and the explicit public icon paths.
- Cache Storage failure must not block normal network delivery or service-worker installation.
- On activation, the worker retains the two most recently created previous SAKINA cache generations and removes only older generations.
- For content-hashed assets missing from the current cache, the worker searches retained previous generations before requesting the asset from the network. This is a bounded compatibility window, not a guarantee for arbitrarily old tabs.

## User-facing limitation

The fallback page is an outage explanation, not an offline copy of SAKINA. It does not establish that the Quran, recitations, prayer data, account features, or other content are available offline. Those capabilities require separate, explicit download/storage workflows and device testing.

## Required verification before claiming offline readiness

Run these checks on a deployed HTTPS origin, on desktop Chromium and Android Chrome / installed PWA:

1. Install or refresh the service worker while online; confirm `/offline.html` is present in `sakina-static-v3`.
2. Open a normal app route while online; confirm the server response is delivered and is not stored in Cache Storage.
3. Disable network and navigate to a same-origin route; confirm the Arabic fallback appears with HTTP 503.
4. Restore network and retry; confirm the real route loads.
5. Confirm API requests, authenticated responses, and range audio requests are not intercepted by the new navigation fallback.
6. Update the worker across multiple releases; confirm activation retains the two newest previous cache generations, removes only older generations, and serves an old hashed chunk from a retained cache when it is absent from the current cache.
7. Repeat after clearing site data and after a failed best-effort cache write.
8. Keep an older tab open across deployment, then load a lazy route that requests a chunk from its original bundle; verify that the retained cache serves it before network fallback.

No deployed-browser, Android, or offline runtime test is implied by this document or by the source changes alone.

## Service worker update policy

- A newly installed worker remains in the browser's waiting state while an older worker controls open pages.
- The application detects `registration.waiting` and `updatefound`, then presents an Arabic in-app update prompt.
- The waiting worker receives `{ type: "SKIP_WAITING" }` only after the user selects the update action.
- The tab whose user approved the update reloads after the new worker takes control; it is not reloaded merely because an update was discovered.
- Other already-open tabs are not automatically reloaded. They receive a separate refresh action after the new worker takes control.
- The first installation is not treated as an update prompt because there is no existing controller.
- Registration listeners are removed on unmount, late registration results are ignored, and already-queued controller/installing callbacks check the disposed flag before changing React state.
- If a worker becomes `redundant` after the user approved an update but before it takes control, the page clears the stuck updating state, keeps the current app available, and offers a deliberate page reload/retry.

## Required update verification

1. Install the first worker; confirm there is no update prompt on first installation.
2. Deploy a changed worker while the app is open; confirm the old worker remains active and the new worker waits.
3. Confirm the Arabic update prompt appears without an automatic reload.
4. Ignore the prompt and continue using the current page; confirm it stays open.
5. Select the update action; confirm the new worker activates and the current page reloads once.
6. Open two tabs and repeat; verify the behavior in both tabs and check for stale asset or navigation errors.
7. Repeat in desktop Chromium and Android Chrome installed PWA, including slow network and offline-to-online transitions.

The source changes and static tests do not replace deployed browser verification. Do not claim update UX is runtime-verified until the above checks pass.


## Lazy-loaded chunk failure recovery

- The root application listens for window errors and unhandled promise rejections, but only recognizes known dynamic-import/chunk-loading failure signatures.
- A recognized failure displays an Arabic recovery message with a deliberate reload action.
- No automatic reload loop is started; the user remains in control and can avoid losing unsaved work.
- This is a best-effort recovery prompt. It does not guarantee that all bundler/browser error shapes are detected, and it must be verified against the production build in desktop and Android browsers.


## Navigation and Android back-button verification

- The router enables TanStack Router scroll restoration and the application navigation surfaces use router links.
- The mobile side drawer is closed when an internal navigation link is selected.
- No global `popstate` handler or direct browser-history override is installed by the root route or router setup.
- These source-level safeguards do not prove Android system Back behavior for an installed PWA. Verify on physical Android Chrome/PWA: navigate between several internal routes, open and close the side drawer, press system Back from a nested route, and confirm the app returns to the previous in-app route rather than exiting unexpectedly. Also verify the expected exit behavior when already at the home route.


## Quran reading-position restoration

- The Quran reader restores the last valid device-local verse when opened without a deep link.
- When the Quran route receives a valid `surah` and `ayah` focus change while the reader is already mounted, it now moves to that verse, clears stale selection/bookmark-panel UI, and persists the new last-reading position.
- Invalid deep-link positions are ignored and do not overwrite the last valid saved position.
- Reading state remains device-local in `localStorage`; clearing browser data or using another browser/device can remove or make it unavailable.
- Verify in browser and installed Android PWA: open Quran, navigate to a verse, use a different valid Quran deep link without leaving the route, reload, and confirm the saved verse is restored. Also test invalid verse values and storage quota/unavailable-storage cases.


### Cross-tab Quran reading-state synchronization

- The Quran reader listens for same-origin browser `storage` events for its device-local reading key.
- A change from another tab refreshes the visible bookmark list and the saved last-reading position without forcibly moving the currently open reader in this tab.
- Clearing local storage in another tab is reflected as an empty reading state.
- The listener is removed when the reader unmounts.
- This is best-effort synchronization, not a transactional multi-writer database: simultaneous edits in separate tabs can still race because localStorage has no compare-and-swap transaction. Verify with two same-origin tabs, bookmark add/remove, last-position changes, clear-site-data, and tab close/unmount.


### Recovery from partially corrupt Quran reading storage

- `loadReading` now validates the saved last position and each bookmark independently.
- A malformed bookmark no longer causes an otherwise valid last position and all valid bookmarks to be discarded.
- Duplicate bookmarks are deduplicated by surah/ayah key; invalid entries are skipped, and the reader's existing Quran-data validation still filters positions outside the actual surah verse count.
- This recovery is read-only: loading does not rewrite or erase the stored value. A later explicit save writes the validated state.
- Test mixed valid/invalid bookmark records, duplicate entries, malformed bookmark collections, invalid JSON, and unavailable/quota-limited storage. Do not claim browser crash durability or cross-device sync from localStorage.


### Quran reader connectivity and bookmark rendering

- The reader now subscribes to both `online` and `offline` events so its connectivity notice updates when network status changes after the page has loaded; both listeners are removed on unmount.
- Bookmark membership during verse rendering uses a memoized key set rather than scanning the full bookmark array for every verse. The set is rebuilt only when the bookmark array changes.
- This is a bounded client-side lookup improvement, not a claim of measured frame-rate or device performance. Validate with large bookmark sets and real desktop/Android devices.
- The connectivity banner is deliberately phrased as a hint: `navigator.onLine` is a browser connectivity heuristic and does not prove that SAKINA's server or a particular endpoint is reachable.



### Quran storage status and non-destructive recovery

- Reading-state loading now distinguishes an empty key, valid data, partially recovered data, malformed JSON/structure, and unavailable storage.
- Partially malformed bookmark entries are skipped while valid positions are retained; the reader displays a notice when recovery skipped invalid records.
- If the existing saved value is invalid JSON or a non-object structure, the save helper refuses to overwrite it. This avoids silently replacing unreadable prior data with an empty or newly edited state.
- If browser storage access is blocked or throws, the reader reports that persistence may not be available. The user can continue in the current session, but changes are not represented as durable.
- A partially recoverable object can be normalized by a later successful reader save. An object with no recognizable valid reading fields is protected from overwrite.
- These safeguards do not provide backups or guarantee recovery from browser storage eviction. Verify quota, blocked storage, malformed JSON, and partial-record recovery in supported browsers.

### Quran verse-selection rendering

- The selected verse IDs are also indexed in a memoized `Set`, avoiding a repeated linear `includes` scan for every rendered verse.
- This complements the memoized bookmark-key set. It is a code-level reduction in repeated lookup work, not a measured performance claim.


### Quran recitation player lifecycle

- The global recitation provider remains above route content, so navigating away from the Quran reader does not automatically terminate an intentionally playing recitation.
- Each `audio.play()` attempt receives a generation token. A rejected promise from an older attempt is ignored after another track or playback attempt has superseded it. Media events (`error`, `timeupdate`, metadata, waiting, and playing) are also checked against the currently selected source so delayed events from an old URL cannot overwrite the new track's state.
- Changing tracks invalidates pending play failures and resets loading/time/error state before loading the next source.
- Explicitly closing the player invalidates pending attempts, pauses playback, removes the media `src`, reloads the element to release the resource, and resets player state.
- Unmounting the global provider captures the audio element during effect setup, then invalidates pending play attempts, pauses playback, removes the source, and reloads the element during cleanup. Capturing the element avoids relying on an object ref that React may already have cleared by passive-effect cleanup time.
- Static regression checks cover stale promise rejection, explicit close/unmount cleanup, and provider placement above route content. They do not simulate real browser media decoding or device audio focus.
- Verify on desktop Chromium and Android Chrome/PWA: rapid track switching, denied autoplay, offline failure, explicit close during playback, route navigation during playback, and leaving the application/provider.


### Personal audio player lifecycle and single-playback coordination

- The shared `pauseOtherAudio` coordinator is used by both the global Quran recitation dock and the reusable Arabic audio player. When either begins playback, sibling HTML audio elements are paused; this is the current single-audio playback policy.
- Personal Arabic audio now tags each play request with a generation token. A delayed rejected `play()` promise cannot display an error after the source has changed or playback has been paused.
- The selected source is tracked so a delayed media `error` event from an older URL does not mark the newly selected source as failed.
- On component unmount, the player invalidates pending attempts, pauses the captured audio element, removes its source, and calls `load()` to release the resource.
- Static regression checks cover these source/attempt guards and unmount cleanup. They do not prove device audio-focus behavior, lock-screen controls, background playback, or uninterrupted recovery after network loss.
- Real-device validation remains required on desktop browsers and Android Chrome/PWA, including switching rapidly between Quran recitation and personal recordings.


### Audio recovery after connectivity changes

- The global recitation dock and personal Arabic audio controls subscribe to browser `online` and `offline` events and remove those listeners during cleanup.
- The offline indicator is a browser connectivity hint only. Returning online clears that hint but does not automatically restart audio; the user must explicitly retry from the recitation retry control or press Play on a personal recording.
- The global recitation player treats a stalled fetch as continued loading, not as a confirmed fatal error. A media `error` remains a generic resource failure because the browser may report network, decoding, or unsupported-source problems through the same event; do not label every such error as a network outage.
- Both audio players require an exact, non-empty `currentSrc` match against the selected absolute URL before accepting play, pause, ended, progress, metadata, stalled, or error events. Events arriving while the browser has no resolved current source, or from an older URL, are ignored rather than being attributed to the newly selected track.
- No automatic audio caching, download, or background playback guarantee is introduced. Offline audio requires a separately reviewed rights-aware download flow. Validate interrupted streams, recovery after reconnect, explicit retry, and rapid source changes on desktop Chromium and physical Android devices.
