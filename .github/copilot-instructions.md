# GitHub Copilot instructions for SAKINA

Read and follow the repository-root `AGENTS.md` before proposing or editing code. It is the authoritative project-wide contract and contains product, architecture, religious-content, privacy, and change-safety requirements. Also follow `docs/AI_TOOLING_AND_CI.md` for the approved AI-tool roles, verification gates, and CI credential prerequisites.

## Mandatory review behavior
- Understand the full call path and related tests before editing; do not patch from an isolated snippet.
- Work only on the assigned feature branch. Never modify `main`, merge, publish, deploy, roll back, or rewrite published history without explicit approval.
- Preserve the existing SAKINA project, feature set, persisted data, Quran corpus, auth, RLS, and deployment configuration.
- Make the smallest targeted change. Do not introduce duplicate projects, feature registries, storage layers, or competing implementations.
- For bug fixes, add a focused regression test when practical. If not practical, state why and list the runtime verification still required.
- Treat Quran text, hadith/dua attribution, reciter identity, and audio licensing as high-integrity data: never fabricate or silently alter them.
- Treat browser storage, API responses, user input, and remote metadata as untrusted. Validate at boundaries and handle failure, cancellation, races, and unmount cleanup.
- Keep secrets and Supabase service-role functionality server-only. Never expose secret values in code, logs, comments, or review output.
- Keep Arabic-first RTL, accessible labels, logical CSS properties, and desktop + Android PWA compatibility.

## Existing project verification commands
The repository currently defines these scripts in `package.json`:
- `bun run test` — Vitest unit tests.
- `bun run lint` — ESLint.
- `bun run build` — Vite production build.

Run them in a project checkout with the approved Bun runtime and lockfile. Do not change package manager, lockfile, dependency-age policy, or package registry configuration merely to make a run pass. Report each command separately and preserve its actual exit status.

## Evidence and reporting
- Never say a command passed unless it was executed and its output checked.
- Distinguish code inspection from tests, browser/device verification, security scans, and deployment checks.
- In reviews, prioritize correctness, data loss, security, privacy, regressions, and accessibility over formatting preferences.
- Report only actionable findings with file/line references, impact, and a concrete remediation. Do not invent findings.
- Before finalizing, inspect the complete diff and ensure no unrelated changes or removed features.
