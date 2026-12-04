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

## Verification status

The source-level regression tests assert router scroll restoration, normal router links, absence of a global popstate redirect, and accessible navigation landmarks. The manual device matrix above is a required test plan, not a report of tests already executed.
