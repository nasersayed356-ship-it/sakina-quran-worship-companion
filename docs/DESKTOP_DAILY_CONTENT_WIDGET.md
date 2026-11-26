# Optional Desktop Daily Content Widget

## Status
Product requirement for the independent desktop development branch `sakina-desktop-adhan`.
This document specifies the feature only; it does not claim that the widget has been implemented.

## Goal
Provide an optional, small, unobtrusive desktop card near the Windows notification area/clock. It presents verified Islamic content at user-selected times and intervals, such as one Quran verse, then a hadith, then a dhikr or a short sourced benefit.

## User controls
- Master enable/disable switch.
- Select content categories independently: Quran verses, hadith, adhkar, and sourced beneficial reminders.
- Select cadence/interval and permitted time windows; allow different schedules for different categories.
- Quiet hours and optional pause for the day.
- Choose presentation mode: brief pop-up near the notification area or a compact persistent panel opened from the tray icon.
- Dismiss, snooze, next item, and open full source/context where available.
- Accessibility controls: readable Arabic font size, RTL layout, contrast, keyboard navigation, and reduced-motion option.
- Do not show content while the user has disabled the feature or during configured quiet hours.

## Content integrity requirements
- Quran: use only an approved, verified Quran text source; preserve exact Uthmani text and display surah and ayah references. Do not paraphrase Quran as a verse.
- Hadith: require exact text, primary/recognized source reference, book/chapter or hadith identifier where available, and a documented grading with the scholar/source responsible for that grading. Do not display a hadith as authenticated when its status is unresolved.
- Adhkar: require source attribution and any relevant count/context; do not silently alter wording.
- General benefits: show author/source and distinguish quotation from editorial summary.
- Unverified, disputed, or rights-unclear material must be excluded from the published rotation until reviewed.
- Maintain provenance and licensing metadata for every content item; do not assume a source's availability grants redistribution rights.

## Scheduling and desktop behavior
- Run through the same native desktop background process as the optional adhan feature; do not depend on a visible browser tab.
- Use local scheduling and a local cache so already-approved content remains available offline.
- Use Windows notification-area integration for access and a non-intrusive popup/panel; avoid stealing focus or covering full-screen work.
- Avoid overlapping the adhan: suppress or defer the content popup during adhan playback and for a configurable short interval around prayer time.
- Ensure each scheduled item is shown at most once per scheduled occurrence, including after sleep/wake, app restart, clock/time-zone changes, or missed timers.
- On wake from sleep, do not dump every missed item; resume at the next valid scheduled occurrence.
- Handle daylight-saving and time-zone changes using local system time while keeping prayer schedules sourced from the existing prayer-time engine where applicable.
- The widget must not claim it is active if its background process or notification permission is unavailable.

## Privacy
- Keep preferences and cached approved content local by default.
- No account, location upload, analytics, or personal reading/prayer history is required for this feature.
- Explain any optional diagnostics or sync separately and obtain consent.

## Acceptance tests
1. Feature is off by default and never appears before the user enables it.
2. Only selected content categories appear, at configured times and within configured windows.
3. Every item displays its required source/reference metadata.
4. Arabic RTL rendering, text scaling, keyboard accessibility, and contrast are verified.
5. Works with the main window minimized and closed to the tray.
6. Cached approved items can appear without internet; missing content does not trigger fabricated placeholders.
7. No duplicate item appears for the same scheduled occurrence after restart or wake.
8. Popups do not interrupt adhan playback and respect quiet hours.
9. Dismiss, snooze, pause, and disable controls work and persist as expected.
10. If the native background process is stopped or notifications are blocked, the UI reports the real state rather than claiming successful scheduling.

## Non-goals
- No social feed, engagement streak, or unmeasured usage statistics.
- No automatic generation of Quranic or hadith content.
- No expansion into a new app section unless later evidence shows it is necessary; the widget is a small optional desktop surface.
- No production rollout or merge to the main branch without explicit user review and approval.
