# PWA deployment security verification

This checklist is a release gate, not evidence that the current deployment has passed.
The application server wrapper in `src/server.ts` can add headers only to responses that reach that entry point. Public files may be served earlier by Nitro or the hosting platform.

## Identify the actual Nitro deployment target first

The current Vite configuration delegates the Nitro build target to the shared TanStack configuration, whose repository comment identifies Cloudflare as the default target. This is a build default, not proof of the production hosting route. Before changing headers configuration, inspect the generated Nitro preset/output and the actual hosting deployment settings. Do not add a Cloudflare Pages `_headers` file or a Nitro route rule by assumption: the correct mechanism depends on whether deployment is Cloudflare Workers, Pages, or another adapter and on whether public assets are served by the worker or the platform static layer.

## Verify the actual deployed responses

Run these checks against the final HTTPS origin after deployment, not against a local development server:

```sh
ORIGIN="https://REPLACE-WITH-DEPLOYED-HOST"

for path in / /sw.js /manifest.webmanifest /favicon.png \
  /icons/icon-192.png /icons/icon-512.png /icons/apple-touch-icon.png; do
  echo "===== $path"
  curl -sS -D - -o /dev/null "$ORIGIN$path"
done
```

Also select at least one real, content-hashed JavaScript asset and one CSS asset from the built HTML and inspect them:

```sh
curl -sS -D - -o /dev/null "$ORIGIN/assets/REPLACE-WITH-REAL-HASHED-FILE.js"
curl -sS -D - -o /dev/null "$ORIGIN/assets/REPLACE-WITH-REAL-HASHED-FILE.css"
```

Do not use guessed asset names. Obtain the exact names from the deployed HTML/build output.

## Acceptance criteria

- Every HTML, public static, icon, manifest, service-worker, and hashed-asset response has the intended baseline security headers:
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: SAMEORIGIN` (or a deliberately reviewed equivalent)
  - The reviewed `Permissions-Policy` required by Quran audio, location, and device-orientation features
  - HSTS only on HTTPS responses
- `/sw.js` is JavaScript with a correct JavaScript MIME type and a revalidation policy so clients can discover updates. It must not be served as HTML or cached immutably.
- `/manifest.webmanifest` has a manifest-compatible JSON MIME type and a revalidation policy.
- PNG icon paths return actual PNG bytes and `Content-Type: image/png`.
- Hashed `/assets/*` files return their correct MIME types and may use long-lived immutable caching only when their names are content-hashed.
- HTML and user-specific/API responses are not accidentally assigned immutable public caching.
- Redirects and error responses are checked as well as successful 200 responses.
- Confirm the same behavior through the actual CDN/hosting path; a local unit test of `withSecurityHeaders` is not sufficient.

## Service-worker lifecycle checks

On a desktop browser and a real Android device separately:

1. Install/open the current version and keep one controlled tab open.
2. Deploy a new build with changed hashed asset names and a changed service-worker script.
3. Confirm the old tab remains usable and the new worker waits rather than taking over immediately.
4. Close all clients controlled by the old worker; confirm the waiting worker activates.
5. Reopen the app and confirm the new version loads.
6. Repeat with network disabled after the new version has loaded; verify only the explicitly cached static assets are available. Do not describe this as full offline support.
7. Confirm no Quran content, account data, API response, Supabase response, or audio file is stored by this worker.

Record browser/device, OS version, deployed build identifier, response headers, and observed results. Do not mark a platform verified based on another platform's result.

## CSP follow-up

Do not add an enforcing Content-Security-Policy until runtime sources are inventoried. The current root document references Google Fonts, and the app uses external backend/audio services. Inventory actual script, style, font, image, connect, media, and worker origins; then deploy a report-only policy, review violations, and only then consider enforcement.
