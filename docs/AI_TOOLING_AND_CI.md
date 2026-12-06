# SAKINA AI tooling and CI readiness

## Purpose

Use AI tools to accelerate implementation without allowing multiple agents to make conflicting changes or bypass the project's safety rules. GitHub is the single source of truth. AI output is advisory until the change has been reviewed and verified.

## Current repository controls

- `AGENTS.md`: authoritative rules for all coding agents.
- `.github/copilot-instructions.md`: GitHub Copilot-specific guidance.
- `.github/skills/code-review/SKILL.md`: security and reliability review checklist.
- Branch protection by process: work on `feature/adhan-muezzin-download-library`; no merge, deployment, production configuration change, or main-branch write without explicit approval.
- Existing verification scripts: `bun run test`, `bun run lint`, and `bun run build`.

## Recommended tool responsibilities

| Tool | Intended responsibility | Approval boundary |
|---|---|---|
| ChatGPT coding/reasoning | Requirements analysis, architecture review, implementation planning, independent review, and change summaries | No claim of execution without actual command output |
| GitHub Copilot | In-editor completion and pull-request review | Must follow repository instructions; suggestions are not approval |
| Context7 (optional, not connected by this repository) | Retrieve version-matched library documentation before using unfamiliar APIs | Documentation only; verify against installed versions |
| Playwright (optional, not configured yet) | Browser end-to-end tests for navigation, responsive layouts, accessibility flows, and PWA behavior | Browser automation does not replace physical Android testing |
| Vitest / ESLint / Vite | Unit tests, static linting, and production build | Required checks must be run and their output inspected |

Do not add multiple autonomous coding agents that can write to the same branch concurrently. If parallel review is used, reviewers should be read-only and return findings; one designated implementer applies changes sequentially.

## CI readiness: currently blocked

A GitHub Actions workflow is intentionally not added yet.

The committed `bun.lock` contains package tarball URLs under the Google Artifact Registry host `europe-west1-npm.pkg.dev`. Google documents that third-party clients must authenticate to Artifact Registry and that package downloads require the Artifact Registry Reader permission. A default GitHub-hosted runner therefore cannot be assumed to have access to these tarballs.

Before enabling CI, the repository owner must arrange a secure, short-lived authentication path for GitHub Actions (prefer workload identity federation/OIDC over a long-lived service-account key), with read-only Artifact Registry access. Do not put credentials in the repository, commit an `.npmrc` containing tokens, or weaken the lockfile's pinned integrity values.

After access is configured and tested, add a workflow that:
1. Checks out the exact commit.
2. Installs the approved Bun version.
3. Installs dependencies with `bun ci` / `bun install --frozen-lockfile`.
4. Runs `bun run test`.
5. Runs `bun run lint`.
6. Runs `bun run build`.
7. Publishes check results only; it must not deploy or modify production.

Do not bypass `bunfig.toml`'s 24-hour package-age guard or rewrite `bun.lock` merely to make CI pass.

## Required review gates for every change

1. Confirm branch and inspect the complete diff.
2. Trace affected callers, persistence, permissions, and data formats.
3. Add a focused regression test when practical.
4. Run relevant tests, lint, and build; report exact commands and outcomes.
5. Review security, privacy, Quran/content provenance, RTL, accessibility, desktop, and Android implications.
6. Re-fetch changed files or inspect the final commit.
7. Keep merge, deployment, migrations, secrets, and production changes behind explicit user approval.

## Current limitations

- No CI workflow is configured in this branch.
- No Playwright dependency or browser E2E suite is configured by this document.
- No physical Android test is implied by a successful web build.
- Context7 and other external AI integrations are not connected merely because they are listed here.
- AI review cannot guarantee zero defects; independent tests and human review remain necessary.

## Exact Artifact Registry CI bootstrap

The current lockfile's tarballs use the HTTPS host `europe-west1-npm.pkg.dev`. Bun supports a user-level `.npmrc` selected with `NPM_CONFIG_USERCONFIG`, environment-variable expansion in `.npmrc`, and host/path-scoped `_authToken` credentials. This allows CI to create a temporary credential file without committing a token or changing `bun.lock`.

Repository administrator setup (outside this code repository):

1. In Google Cloud, create or select a dedicated CI identity and a Workload Identity Federation pool/provider that trusts only this GitHub repository. Restrict the provider condition to the exact repository identity and the approved feature branch/workflow; do not trust all repositories under the owner.
2. Grant that identity only `roles/artifactregistry.reader` on the package repository used by the lockfile. No writer, administrator, deployment, or production permissions are needed.
3. In GitHub repository Actions variables, set:
   - `GCP_WORKLOAD_IDENTITY_PROVIDER`: full Workload Identity Provider resource name.
   - `GCP_SERVICE_ACCOUNT`: dedicated service-account email used for federation.
   These are identifiers, not private keys. Never store a service-account JSON key.
4. The workflow must request only `contents: read` and `id-token: write`, authenticate with `google-github-actions/auth` using `token_format: access_token`, and use a short-lived token.
5. Immediately before dependency installation, create a runner-temporary npm config with restrictive file permissions. Configure the credential for `//europe-west1-npm.pkg.dev/:_authToken` as `oauth2accesstoken:<short-lived-access-token>`, set `NPM_CONFIG_USERCONFIG` to that temporary file, and do not print the token or upload the file as an artifact.
6. Run `bun ci`, then tests, lint, and build. Delete the temporary config even on failure. Do not cache credentials; cache only Bun's package cache if needed.
7. Validate the federation condition with a workflow run on the approved branch before enabling pull-request triggers. Fork-originated pull requests must not receive cloud identity.

The workflow must not be committed until the repository variables and Google Cloud federation/IAM policy are configured and the action versions are pinned to reviewed immutable commit SHAs. This avoids adding a knowingly failing CI workflow or widening cloud access to make it pass.

### Source references used for this procedure

- Google Artifact Registry npm authentication: access tokens and third-party client authentication.
- Google Artifact Registry IAM: Reader is sufficient for package downloads.
- GitHub Actions OIDC for Google Cloud: short-lived federation, `id-token: write`, and provider attribute conditions.
- Bun `.npmrc` support: `NPM_CONFIG_USERCONFIG`, environment expansion, and registry-scoped credentials.
- Bun CI install: `bun ci` is equivalent to `bun install --frozen-lockfile`.
