# SAKINA — Windows Desktop Adhan

## Status

**Approved requirement; implementation not yet complete.** This document records the agreed scope and acceptance criteria. It is not evidence that a desktop executable or background adhan already exists.

Work is isolated on branch `sakina-desktop-adhan`. Do not merge to `main`, publish, deploy, or alter the existing web app without the user's separate explicit approval.

## User outcome

On Windows, SAKINA should play the selected adhan at each enabled prayer time while its window is minimized or hidden. Closing the window with the window close control should hide the app to the Windows notification area (System Tray), not terminate the background process. The user must be able to explicitly exit from the tray menu.

## Preferred technical direction

Evaluate **Tauri 2** as the first desktop-shell candidate, subject to a working proof that the current TanStack Start application can be packaged reliably. The current app is TanStack Start with SSR/Nitro; do not assume it is a static Vite SPA or change its production build mode without a separate compatibility test.

The desktop runtime should provide:

- A native Windows System Tray icon and Arabic tray menu: فتح سكينة، إيقاف/استئناف الأذان، الإعدادات، خروج.
- Close-to-tray behavior; minimize must not stop the scheduler.
- Optional launch at Windows sign-in, off by default and explicitly enabled by the user.
- A native background scheduler and local audio playback independent of the webview/window lifecycle.
- Local persistence of the user's opt-in, enabled prayers, selected licensed audio asset, volume, calculation method, madhab, coordinates, timezone, and schedule metadata.
- Reconciliation of the next prayer schedule on app launch, settings/location changes, date rollover, timezone/DST changes, and resume after sleep.
- Offline playback from a verified local audio file. Network access must not be required at prayer time.
- Duplicate suppression using a stable local prayer-event identity and durable playback history.
- Honest status reporting: scheduled, playing, muted, paused, unavailable, or failed. Never show “working” unless the native scheduler confirms it.
- A test-play action, volume control, per-prayer toggles, temporary mute, and an unmistakable stop/exit control.
- No location, prayer history, or audio preferences sent to a server for adhan operation.

## Scheduling and reliability rules

1. Reuse the existing on-device `adhan` calculation settings as the source of truth. If native code needs to calculate prayer times independently, prove parity against the existing TypeScript implementation across supported calculation methods, madhabs, timezones, and DST boundaries before release.
2. Schedule only the five obligatory prayers by default; sunrise is not an adhan event. Any special alerts must be separately labelled and opt-in.
3. Store schedule times as timezone-aware instants, not ambiguous local clock strings.
4. On wake from sleep, recompute the schedule. Do not play stale missed adhans after a long sleep; define and test a small configurable lateness tolerance.
5. Ensure one event can play at most once, including after app restart, repeated timer callbacks, system clock changes, or duplicate native notifications.
6. If the audio file is missing, corrupt, or not licensed for the intended use, do not play it; report the actual failure and offer a verified alternative.
7. Do not force the computer to remain awake. While Windows is asleep or powered off, audio cannot be guaranteed. The app can reconcile missed events after resume according to the lateness policy.
8. Closing the window hides to tray. Choosing “خروج” terminates the scheduler; adhan after explicit exit is out of scope for the first release. A separate Windows Task Scheduler integration may be evaluated later, but must not be implied as available.

## Audio rights and provenance

Every bundled or downloaded adhan recording must have a verified reciter/work attribution, source URL, license or written permission, and permitted redistribution/offline-use terms recorded in the project. Do not bundle recordings merely because they are publicly accessible. Keep the audio catalog separate from Quran recitation assets and preserve existing audio-player behavior.

## Delivery stages

### Stage A — compatibility spike
- Confirm Tauri 2 can host the current TanStack Start application without breaking SSR/web builds.
- Verify Windows packaging, signing requirements, updater implications, and plugin compatibility.
- Verify tray lifecycle, close-to-tray, autostart opt-in, native audio playback, and local persistence in a minimal throwaway spike.
- Do not change the existing production build path until this passes.

### Stage B — integrated implementation
- Add the desktop shell and native scheduler on this branch only.
- Connect existing prayer settings to the native scheduler without duplicating or silently changing user settings.
- Add Arabic desktop controls and truthful scheduler status.
- Keep the web/PWA behavior intact and clearly label its more limited background guarantees.

### Stage C — verification
Test on real Windows 10/11 machines:
- window open, minimized, and hidden to tray;
- app launch at sign-in when opted in;
- offline playback;
- all five prayers and per-prayer disable;
- duplicate suppression and app restart;
- sleep/wake, timezone, DST, manual clock changes;
- missing/corrupt audio, muted system volume, audio device unavailable;
- explicit exit and subsequent relaunch;
- uninstall and removal of autostart/tray resources.

Run the repository lint, type-check (if configured), unit tests, and production web build, plus Windows desktop build and manual acceptance tests. Record actual results; do not claim unrun tests passed.

## Acceptance criteria

The feature is not complete until the packaged Windows app demonstrably plays the selected licensed adhan once at a test prayer event while minimized and while hidden to tray, including with the network disconnected; persists settings across restart; starts at sign-in only when opted in; and reports failures honestly. No merge or publication occurs without the user's review and explicit approval.
