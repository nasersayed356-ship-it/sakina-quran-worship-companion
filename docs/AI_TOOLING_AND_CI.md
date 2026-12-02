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
