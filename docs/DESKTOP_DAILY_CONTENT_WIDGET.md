# Optional Desktop Daily Content Widget

## Status

**In progress — implementation kickoff on the isolated desktop branch `sakina-desktop-adhan`.**

The user-approved requirements are finalized and implementation work is being tracked here. The settings model and Arabic settings UI are implemented on this branch. The native popup/tray widget, background scheduler integration, content delivery, and Windows behavior are **not yet implemented or tested**. Automated tests have been added but have not yet been executed. This status must not be represented as a completed feature.

Keep all work on `sakina-desktop-adhan`. Do not merge to `main`, publish, deploy, or alter the existing web app without the user's separate explicit approval.

## Goal

Provide an optional, small, unobtrusive desktop card near the Windows notification area/clock. It presents verified Islamic content at user-selected times and intervals, such as a Quran verse, a hadith, a dhikr, or a short sourced benefit.

## Settings button and multi-select behavior

The widget must include a clearly labelled **«الإعدادات»** button that opens a dedicated, accessible settings panel.

The content-type selector must use independent multi-select checkboxes for:

- Quran verses (آية قرآنية)
- Verified hadith (حديث موثق)
- Authentic adhkar (ذكر صحيح)
- Sourced Islamic benefits (فائدة إسلامية موثقة)

Selection behavior is mandatory:

- The user may select **one category only**.
- The user may select **any combination of multiple categories**.
- The user may select **all categories together**.
- Provide **«تحديد الكل»** and **«إلغاء تحديد الكل»** actions.
- Do not force the user to enable all categories or a minimum number of categories.
- Persist the selected categories locally and restore them after restart.
- If all categories are deselected, keep the feature disabled or show a clear validation message; never silently re-enable content.

## User controls

- Master enable/disable switch for the widget.
- «الإعدادات» button and a dedicated settings panel.
- Independent multi-select category checkboxes, including select-all and clear-all.
- Configurable interval and allowed display windows.
- Option to define a separate schedule/interval for each selected category.
- Quiet hours and optional pause for the day.
- Automatic suppression/deferment during adhan playback and configured quiet hours.
- Offline mode using only locally cached, approved, rights-cleared content.
- Presentation mode: brief popup near the notification area/clock or a compact panel opened from the tray icon.
- Dismiss, snooze, next item, close window, and open full source/context where available.
- Accessibility controls: readable Arabic font size, RTL layout, contrast, keyboard navigation, and reduced-motion option.
- Do not show content while the user has disabled the feature or outside configured display windows.

## Scheduling behavior

- Each selected category follows its configured schedule; if the user chooses one shared interval, use that interval consistently.
- If category-specific schedules are configured, honor them independently and resolve collisions without stacking intrusive popups.
- If an occurrence falls during adhan playback or quiet hours, defer it to the next allowed time according to a documented rule; do not display a backlog of missed items.
- Show each scheduled item at most once per occurrence, including after sleep/wake, app restart, clock/time-zone changes, or missed timers.
- On wake from sleep, resume at the next valid occurrence rather than dumping missed items.
- Do not steal keyboard focus or interrupt full-screen work.

## Content integrity requirements

- Quran: use only an approved, verified Quran text source; preserve exact Uthmani text and display surah and ayah references. Do not paraphrase Quran as a verse.
- Hadith: require exact text, primary/recognized source reference, book/chapter or hadith identifier where available, and a documented grading with the scholar/source responsible for that grading. Do not display a hadith as authenticated when its status is unresolved.
- Adhkar: require source attribution and any relevant count/context; do not silently alter wording.
- General benefits: show author/source and distinguish quotation from editorial summary.
- Unverified, disputed, or rights-unclear material must be excluded from the published rotation until reviewed.
- Maintain provenance and licensing metadata for every content item; do not assume a source's availability grants redistribution rights.
- Never fabricate fallback religious content when the offline cache is empty or a source cannot be verified.

## Scheduling and desktop behavior

- Run through the same native desktop background process as the optional adhan feature; do not depend on a visible browser tab.
- Use local scheduling and a local cache so already-approved content remains available offline.
- Use Windows notification-area integration for access and a non-intrusive popup/panel; avoid stealing focus or covering full-screen work.
- Avoid overlapping the adhan: suppress or defer the content popup during adhan playback and for a configurable short interval around prayer time.
- Handle daylight-saving and time-zone changes using local system time while keeping prayer schedules sourced from the existing prayer-time engine where applicable.
- The widget must not claim it is active if its background process or notification permission is unavailable.

## Privacy

- Keep preferences and cached approved content local by default.
- No account, location upload, analytics, or personal reading/prayer history is required for this feature.
- Explain any optional diagnostics or sync separately and obtain consent.

## Implementation checklist

- [x] User requirements and multi-select behavior documented.
- [ ] Inspect the current desktop branch architecture and choose a compatible native popup/tray integration.
- [x] Implement the settings model, validation, and local persistence through the existing versioned local settings store.
- [x] Implement the Arabic RTL settings UI with multi-select, select-all, and clear-all.
- [x] Implement shared/per-category interval preferences, display windows, quiet-hour preferences, and a pure scheduling-eligibility function; native timer execution remains pending.
- [ ] Connect scheduling to the native background runtime and adhan suppression.
- [ ] Add verified, rights-cleared content catalog and offline cache with provenance metadata.
- [ ] Implement popup/panel actions: dismiss, snooze, next, close, and open source.
- [x] Add automated unit-test coverage for settings defaults/parsing, category selection data, clock windows, quiet hours, and adhan suppression (execution still pending).
- [ ] Add native integration tests for persistence across desktop restarts, duplicate suppression, and offline delivery.
- [ ] Verify behavior on real Windows 10/11 systems, including tray lifecycle, focus behavior, sleep/wake, and adhan overlap.
- [ ] Record actual test results before calling the feature ready.

## Acceptance tests

1. Feature is off by default and never appears before the user enables it.
2. The user can choose one category, any combination, or all categories; select-all and clear-all behave correctly.
3. Only selected categories appear, at configured times and within configured windows.
4. Separate category schedules and a shared interval both work as configured.
5. Every item displays its required source/reference metadata.
6. Arabic RTL rendering, text scaling, keyboard accessibility, and contrast are verified.
7. Works with the main window minimized and closed to the tray.
8. Cached approved items can appear without internet; missing content does not trigger fabricated placeholders.
9. No duplicate item appears for the same scheduled occurrence after restart or wake.
10. Popups do not interrupt adhan playback, steal focus, or violate quiet hours.
11. Dismiss, snooze, pause, close, open-source, and disable controls work and persist as expected.
12. If the native background process is stopped or notifications are blocked, the UI reports the real state rather than claiming successful scheduling.

## Non-goals

- No social feed, engagement streak, or unmeasured usage statistics.
- No automatic generation of Quranic or hadith content.
- No expansion into a new app section unless later evidence shows it is necessary; the widget is a small optional desktop surface.
- No production rollout or merge to the main branch without explicit user review and approval.
