# Cloudflare Workers deployment readiness

This document records the runtime checks required before SAKINA can be deployed. It is a preparation checklist, not a deployment configuration or approval to publish.

## What the repository currently builds

The production build emits a Nitro server entry at `.output/server/index.mjs` and public assets under `.output/public`. The application uses TanStack Start SSR; publishing only the public directory would omit the server runtime and is not a supported deployment of the current application.

Before selecting a deploy command or adding a Wrangler configuration, inspect the exact generated `.output/server/wrangler.json` from the same successful build. Do not replace or override Nitro's generated configuration based on assumptions.

## Required runtime environment

The server-side Supabase integration reads these names at request time:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Configure them in the hosting provider's runtime environment. The service-role key must be stored as a secret and must never be added to a tracked file, client-side variable, build artifact, or browser bundle. It bypasses Row Level Security and is only for trusted server-side operations.

Do not copy values from a developer's local environment into production automatically. Confirm the intended Supabase project and permissions before setting production values.

## Cloudflare compatibility requirements to verify

The current server integration accesses runtime values through `process.env`. Cloudflare documents that this requires Node.js compatibility and automatic process-environment population. Before deploying, verify the generated Worker configuration has a compatible date and flags:

- Use a compatibility date on or after `2026-08-04`, or explicitly configure the required Node.js compatibility flags if an earlier date is intentionally selected.
- Confirm `process.env` population is enabled; Cloudflare documents `nodejs_compat_populate_process_env` for this behavior.
- Confirm runtime secrets and text bindings are available to the Worker during the request lifecycle.
- Confirm no secret is read at module initialization or exposed through client-side imports.

References:
- https://developers.cloudflare.com/workers/configuration/compatibility-flags/
- https://developers.cloudflare.com/workers/configuration/environment-variables/
- https://nitro.build/deploy/providers/cloudflare

## Release gates

Do not deploy until all of the following are verified:

1. The exact generated Wrangler configuration and Nitro preset are reviewed.
2. Runtime environment names and secret bindings are configured without exposing secret values.
3. A preview deployment starts and serves SSR routes, not just static assets.
4. Supabase sign-in, token validation, RLS-protected user data, and any admin-only server operation are tested against the intended project.
5. Security headers, CSP report-only findings, redirects, error handling, and asset paths are checked on the preview origin.
6. PWA install, service-worker update, offline behavior, browser Back behavior, and Android behavior are tested on real supported devices.
7. The preview commit and test results are reviewed before a separate explicit production-release approval.

A successful CI build does not prove that runtime bindings, authentication, PWA behavior, or deployment work. No deployment is performed by this checklist.
