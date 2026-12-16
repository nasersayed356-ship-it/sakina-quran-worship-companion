# SAKINA AI tooling and CI readiness

## Purpose

Use AI tools to accelerate implementation without allowing multiple agents to make conflicting changes or bypass the project's safety rules. GitHub is the single source of truth. AI output is advisory until the change has been reviewed and verified.

## Current repository controls

- `AGENTS.md`: authoritative rules for all coding agents.
- `.github/copilot-instructions.md`: GitHub Copilot-specific guidance.
- `.github/skills/code-review/SKILL.md`: security and reliability review checklist.
- Branch protection by process: work on `feature/adhan-muezzin-download-library`; no merge, deployment, production configuration change, or main-branch write without explicit approval.
- Verification scripts: `bun run test`, `bun run lint`, and `bun run build`.

## Recommended tool responsibilities

| Tool | Intended responsibility | Approval boundary |
|---|---|---|
| ChatGPT coding/reasoning | Requirements analysis, architecture review, implementation planning, independent review, and change summaries | No claim of execution without actual command output |
| GitHub Copilot | In-editor completion and pull-request review | Must follow repository instructions; suggestions are not approval |
| Context7 (optional, not connected by this repository) | Retrieve version-matched library documentation before using unfamiliar APIs | Documentation only; verify against installed versions |
| Playwright (optional, not configured yet) | Browser end-to-end tests for navigation, responsive layouts, accessibility flows, and PWA behavior | Browser automation does not replace physical Android testing |
| Vitest / ESLint / Vite | Unit tests, static linting, and production build | CI results must be inspected for the exact commit |

Do not add multiple autonomous coding agents that can write to the same branch concurrently. If parallel review is used, reviewers should be read-only and return findings; one designated implementer applies changes sequentially.

## Current GitHub Actions quality workflow

The branch now contains `.github/workflows/quality.yml`. It runs on pushes to `feature/adhan-muezzin-download-library` and pull requests targeting `main`.

The workflow:
1. Checks out the triggering commit.
2. Sets up Bun.
3. Installs the lockfile-pinned dependencies with `bun install --frozen-lockfile`.
4. Type-checks the reciter catalogue audit script using `tsconfig.audit.json`.
5. Runs `bun run test`.
6. Runs ESLint with the formatting-only Prettier rule disabled for this CI step.
7. Builds the production application.
8. Uploads the generated Cloudflare runtime configuration as a short-lived review artifact.

The workflow declares only `contents: read` permissions. It does not deploy, publish, merge, or modify production. Its concurrency group cancels an older run for the same Git ref when a newer run starts.

A successful workflow run verifies only the checks and commit shown in that run. It does not prove browser behavior, Android installation, offline content availability, audio rights, or production deployment readiness. The workflow does not currently run a full application-wide standalone TypeScript check or browser end-to-end suite; the production build and automated tests are separate gates, not substitutes for device testing.

## Required review gates for every change

1. Confirm branch and inspect the complete diff.
2. Trace affected callers, persistence, permissions, and data formats.
3. Add a focused regression test when practical.
4. Run relevant tests, lint, and build; report exact commands and outcomes.
5. Review security, privacy, Quran/content provenance, RTL, accessibility, desktop, and Android implications.
6. Re-fetch changed files or inspect the final commit.
7. Keep merge, deployment, migrations, secrets, and production changes behind explicit user approval.

## Current limitations

- No Playwright dependency or browser E2E suite is configured.
- No physical Android test is implied by a successful CI run.
- CI success does not validate the deployed website or resolve a GitHub Pages 404.
- Context7 and other external AI integrations are not connected merely because they are listed here.
- AI review cannot guarantee zero defects; independent tests and human review remain necessary.
- The Cloudflare runtime-config artifact is for review only; its presence is not a deployment.

## Package registry and credential safety

The lockfile may reference packages hosted outside the public npm registry. The current quality workflow has completed dependency installation successfully on the recorded CI runs, without adding cloud identity permissions or package credentials to the workflow.

If a future lockfile change causes dependency installation to require private registry authentication, stop and review the exact registry host and access requirements before changing CI. Prefer short-lived, narrowly scoped federation where appropriate. Never commit tokens, service-account keys, credential-bearing `.npmrc` files, or weaken lockfile integrity values to bypass an installation failure. Any new cloud identity permissions must be reviewed independently and must not grant deployment or production access.

