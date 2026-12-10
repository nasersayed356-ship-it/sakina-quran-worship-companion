# SAKINA deployment decision and release checklist

## Selected hosting direction

Use **Cloudflare Workers with the Nitro-generated Cloudflare runtime** for the complete application.

This is the least disruptive hosting direction because the current production build already emits a Cloudflare/Nitro server runtime. It preserves the current TanStack Start SSR architecture and leaves the existing Supabase authentication, server middleware, and server-only code on a server-capable runtime.

GitHub remains the source repository and review workflow. GitHub Pages is not the production host for the current full application: it serves static files and cannot execute the generated SSR/server runtime. A Pages-only release would require a separately reviewed static-export architecture and a careful redesign or relocation of server-dependent features.

## Current release state

- Deployment is intentionally manual and is not triggered by this document.
- No production deployment, DNS change, PR merge, or GitHub Pages setting change is authorized by this runbook.
- The existing feature branch and draft PR remain the review boundary.
- A successful CI build is not proof that the application is deployed or operational.

## Required Cloudflare configuration

Before any deployment, an authorized project owner must configure the Cloudflare account and a deployment token with the minimum required Workers deployment permissions.

Configure application runtime values in the Cloudflare Worker environment/secrets, not in source files or GitHub commits. At minimum, review the runtime requirements in the Supabase integration and confirm the correct values for:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` only if a reviewed server-only code path actually requires it

Never put a service-role key in a `VITE_*` variable, browser bundle, committed `.env` file, workflow log, or client-side code. Keep public publishable configuration separate from private server credentials. Confirm Supabase redirect URLs, allowed origins, and authentication callback behavior for the final HTTPS hostname before opening the site to users.

## Pre-deployment checks

1. Confirm the exact reviewed commit and that the intended PR has passed required checks.
2. Inspect the generated Nitro Cloudflare configuration from the production build; do not hand-author a competing Wrangler configuration without a demonstrated need.
3. Confirm all required Worker bindings and runtime environment variables are present without printing secret values.
4. Verify Supabase authentication, refresh, logout, user-scoped RLS access, and any server-only administrative operation in a non-production/staging environment.
5. Verify SSR page loads, deep links, browser refresh, error handling, security headers, and CSRF-protected server functions.
6. Verify the PWA manifest, service-worker scope, update lifecycle, offline fallback, and install prompts on desktop Chromium and Android Chrome.
7. Verify audio playback and user-controlled recording lifecycle; do not claim offline audio or notifications until tested on real devices.
8. Review logs for accidental exposure of tokens, personal data, location, or recordings.
9. Obtain explicit release approval before deploying production.

## Build and deployment command

The current CI build produces the Nitro Cloudflare runtime and has reported the prebuilt Nitro deployment path. The deployment operator must verify the exact command against the generated artifact and installed Nitro version before using it:

```sh
bun install --frozen-lockfile
bun run build
bunx nitro deploy --prebuilt
```

Do not run the deployment command as part of ordinary tests or pull-request validation. It is a production-changing operation and requires explicit approval.

## GitHub Pages alternative

A static GitHub Pages version may be considered only as a separate architecture proposal. Before attempting it, inventory every server route, server function, SSR dependency, authentication flow, and runtime secret. Any static-only variant must clearly identify features that would stop working or move to a separately secured backend. Do not silently downgrade the complete application to a static shell.

## Runtime inspection notes — 2026-12-08

The latest successful CI artifact `cloudflare-generated-runtime-config` was downloaded and inspected. Its generated `wrangler.json` declares:

- `compatibility_flags: ["nodejs_compat"]`
- `compatibility_date: "2026-12-08"`
- Nitro's generated entry point `index.mjs` and the `ASSETS` binding.

This confirms the build is targeting a Cloudflare Worker with Node.js compatibility enabled; it does not prove that every server-only dependency is compatible at runtime.

The source tree contains a server-only Supabase admin client at `src/integrations/supabase/client.server.ts`. It requires `SUPABASE_SERVICE_ROLE_KEY` and bypasses RLS. The source tree also contains `src/integrations/supabase/cron-auth.ts`, which expects `LOVABLE_CRON_SECRET` (and optionally `LOVABLE_CRON_SECRET_PREVIOUS`) and imports `node:crypto`. Their presence alone does not prove that the current app invokes either module. Before staging, trace all imports/call sites and classify each variable as required, unused, or feature-specific. Do not provision a service-role or cron secret merely because the helper exists.

The browser/server Supabase integration also expects `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY` in the appropriate build/runtime contexts. Verify which values are build-time public configuration and which must exist in the Worker at request time. Never expose service-role or cron secrets through `VITE_*` variables.

The CI run for commit `34ffdd469c6a6486bbef6553e07cdad316f3050c` completed successfully, including tests, lint, production build, and upload of the generated runtime config. This remains build/CI evidence only; no staging or production request was executed.
