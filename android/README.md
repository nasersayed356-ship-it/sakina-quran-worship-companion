# سَكِينَة — Android container spike

This is an isolated proof of concept, not a release application.

## Build contract

1. Build the existing TanStack Start SPA shell from the repository root:
   `bun run build:android-spike`.
2. Copy the generated `.output/public/` directory into
   `android/app/src/main/assets/` (the CI workflow performs this step).
3. Build the Android module with Gradle:
   `gradle -p android :app:assembleDebug`.

Generated web assets are intentionally not committed. The native project must
always package assets from the same CI build that produced the SPA shell.

## WebView security and routing

- Uses AndroidX `WebViewAssetLoader` at
  `https://appassets.androidplatform.net`; it does not use `file://`.
- Uses the packaged `_shell.html` for root and extensionless client routes.
- Existing files are served as files. Missing file-like paths return 404.
- API/server-looking paths are not rewritten to the SPA shell.
- JavaScript is enabled for the React app; no JavaScript bridge is exposed.
- File/content access and mixed content are disabled; cleartext HTTP is disabled.
- Top-level navigation is restricted to the packaged app origin.
- Remote subresources are restricted to exact HTTPS GET hosts observed in the
  packaged app: `fonts.googleapis.com`, `fonts.gstatic.com`, and
  `cdn.mp3quran.net`. Remote main-frame navigation, non-GET requests, custom
  ports, HTTP, and all other remote hosts are rejected.
- This allowlist is specific to the inspected build. Any future API/CDN host
  must be reviewed and added deliberately; do not broaden it to arbitrary HTTPS.

## Explicitly not implemented

No Media3/ExoPlayer, foreground service, lock-screen controls, offline download
manager, native notifications, authentication redesign, Supabase/RLS changes,
or production deployment is included. A successful Gradle build would prove
packaging only; Android emulator/device route, storage, audio and auth tests
remain separate acceptance gates.
