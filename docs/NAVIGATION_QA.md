# Navigation and Back-Button QA

## Current implementation

- Internal destinations use TanStack Router `Link` components in the desktop sidebar, mobile drawer, quick navigation, and home shortcuts.
- The router has `scrollRestoration: true`; returning to a history entry should restore its scroll position.
- No app-wide `popstate` handler or custom `window.history.back()` redirect is installed. The browser and Android system Back action remain under router/browser history handling.
- The mobile drawer closes after selecting an internal route.
- The root error and not-found screens offer explicit recovery links; these are not a substitute for history navigation.

## Manual regression matrix (must be executed on real devices)

| Scenario | Desktop browser | Android browser / installed PWA |
| --- | --- | --- |
| Open Home, then Quran from an internal link; press browser Back | Verify Home returns, not browser exit | Verify Home returns, not app exit |
| Open Quran, scroll to a known ayah, visit another internal section, press Back | Verify Quran and its prior scroll position return | Verify Quran and its prior scroll position return |
| Navigate through three internal sections; press Back twice | Verify each prior section returns in order | Verify each prior section returns in order |
| Open the mobile drawer, choose a section | N/A | Verify drawer closes and destination loads |
| Open a nested route or query-focused Quran link, then Back | Verify prior URL and view return | Verify prior URL and view return |
| Open app directly in a fresh tab, press Back | Verify normal browser behavior; app must not fabricate an in-app previous page | Verify normal Android/browser behavior; app must not trap Back or force-close |
| Trigger a route loading error, use retry, then Back | Verify history remains usable | Verify history remains usable |

## Acceptance criteria

1. Internal navigation creates normal history entries; do not convert ordinary section links to `replace` navigation.
2. Browser Back and Android system Back return to the previous in-app route whenever a prior in-app history entry exists.
3. At the first history entry, the app must not create a fake prior route or trap the user; normal browser/OS behavior applies.
4. Returning to a prior route should preserve the router-managed scroll position where the browser and page lifecycle permit it.
5. Do not add a global `popstate` handler, forced reload, or custom exit interception without a separately reviewed requirement.
6. Execute the matrix on current desktop Chrome/Firefox and Android Chrome, both browser tab and installed PWA, before claiming device-level verification.

## Quran reading-position regression checks

- On desktop and Android, open a surah and scroll manually until a different ayah crosses the center of the viewport; leave the reader and reopen it. Confirm the last-read position follows the visible ayah.
- Repeat while scrolling quickly and while the browser tab/app is backgrounded; confirm there is no forced scroll jump and no repeated error-toast flood.
- With browser storage unavailable or malformed, confirm the reader shows its storage warning and does not overwrite the existing damaged data.
- Confirm tapping an ayah or using the explicit jump control still scrolls to the chosen ayah and saves it.
- Confirm the passive tracker is disabled gracefully when `IntersectionObserver` is unavailable.

## Responsive and touch-target checks

- At a 320 CSS-pixel viewport width, verify the surah index, verse text, font-size slider, ayah jump form, range inputs, and previous/next controls reflow without horizontal page scrolling.
- Verify the Quran font slider has a 44px-high interaction area and a clearly visible focus indicator on keyboard navigation.
- Verify icon-only controls provide at least 44×44 CSS-pixel hit areas on touch devices.
- Repeat with senior mode enabled and the largest Quran font setting; ensure controls remain reachable and verse text does not overlap.
- Check desktop mouse, keyboard, Android touch, and screen-reader names for all icon-only controls.

## Verification status

The source-level regression tests assert router scroll restoration, normal router links, absence of a global popstate redirect, and accessible navigation landmarks. The manual device matrix above is a required test plan, not a report of tests already executed.


## Recitation and audio continuity regression checks

| Scenario | Expected behavior |
| --- | --- |
| Start a recitation, then disable network before enough audio is buffered | The player shows a recoverable error and pauses a stalled stream; it does not pretend the track completed |
| Restore network connectivity | The error remains available for a deliberate retry; no audio starts automatically |
| Tap retry after connectivity returns | The selected source is loaded again only after the user's action |
| Switch reciter/surah while the previous source is waiting | Events from the previous source must not change the new track's state |
| Pause the player, then deliver a delayed play rejection | The stale rejection must not replace the current paused state with an error |
| Move the app/browser to the background and return | Do not force playback to resume; if the browser/OS paused media, show the paused state and wait for a user tap |
| Finish the current surah | Stop at the end; do not advance or autoplay the next surah |
| Start a personal recording while a recitation is playing, or vice versa | The shared audio coordinator pauses the other player; no overlapping app audio |
| Repeat the scenarios on Android Chrome and desktop browsers | Verify the same manual-recovery behavior; record browser/device versions |

### Offline detection caveat

- `navigator.onLine` and the `online`/`offline` events are advisory hints, not proof that a specific audio host is reachable.
- Media readiness is checked separately through `HTMLMediaElement.readyState`; a source without future buffered data is treated as unable to continue during a reported offline transition.
- A retry remains available even when the browser reports offline, because network-status heuristics can be inaccurate.
- Reconnection never invokes `play()`; the user must press Play or Retry.

### Verification status

These are manual regression steps for real desktop and Android devices. Source-level assertions cover the offline guard and the absence of automatic replay, but do not replace network-throttling, background/foreground, or real-device testing.

## Audio player accessibility regression checks

- Navigate to the global recitation player and personal recording controls using only Tab and Shift+Tab; the technical audio elements must not receive focus or appear as duplicate unlabeled controls.
- Confirm every icon-only playback, previous/next, retry, and close control has a meaningful Arabic accessible name.
- With a screen reader enabled, start a personal recording on a throttled connection; confirm the loading message is announced as a polite status and disappears when playback starts, pauses, ends, or fails.
- Confirm buffering does not generate repeated assertive announcements and playback time updates are not exposed as a live region.
- Confirm the personal recording controls are announced as a named group using their supplied recording label.
- On touch devices, verify icon buttons and seek sliders remain at least 44 CSS pixels high; test at 320 CSS-pixel width and with senior mode enabled.
- Confirm keyboard users can focus and operate the seek and volume sliders, and that visible focus indicators remain clear in both light and dark themes.

### Source-level accessibility implementation

- Technical audio elements are hidden from assistive technology and keyboard focus; visible React controls provide the accessible interaction.
- Personal audio controls expose a named group and a polite loading status. The status is not tied to the continuously changing playback clock.
- The 44px button and slider interaction areas are defined in the shared UI primitives.
- These source-level checks do not replace manual screen-reader and device testing.
