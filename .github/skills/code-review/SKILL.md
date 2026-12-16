---
name: sakina-code-review
description: Security- and reliability-focused review of SAKINA changes, especially Quran integrity, SSR, PWA, IndexedDB, audio recording, and Android/browser behavior.
---

# SAKINA code review skill

## Before reviewing
1. Read the repository-root `AGENTS.md` and `.github/copilot-instructions.md`.
2. Inspect the complete changed-file list and full relevant diffs, not just commit summaries.
3. Trace affected functions, callers, state ownership, persistence boundaries, and existing tests.
4. Confirm the review target branch and base commit. Never infer that a change is safe because it is on a feature branch.

## Review checklist

### Security and server boundaries
- Check untrusted input and remote metadata validation, XSS/unsafe HTML, URL construction, CSRF, authorization, RLS, secret exposure, and server/browser import boundaries.
- Check SSR request isolation: no mutable module-level state shared between concurrent requests unless concurrency-safe by design.
- Check HTTP security headers and CSP changes against actual runtime resources; do not recommend a guessed restrictive policy.
- Review dependency changes and lockfile integrity. Do not bypass package-age or supply-chain controls.

### Quran and religious content
- Ensure canonical Quran text is sourced from the verified licensed corpus and is not generated, retyped, normalized, or altered.
- Check source notices, attribution, and mechanical derivation tests.
- Flag unverified hadith, dua, scholar, reciter, or audio claims. Do not silently make religious-content decisions.

### IndexedDB and local data
- Verify transaction handlers are attached before requests/writes are queued.
- Verify atomicity when multiple stores are changed, abort behavior, request-vs-transaction completion, and preservation of the original error.
- Check corrupt/missing records, schema validation, quota failures, zero-byte audio, and orphan metadata/audio.
- Check concurrent rename/delete/playback/save paths and ensure no stale asynchronous result resurrects deleted data.
- Preserve existing persisted formats unless a migration is explicitly designed and tested.

### MediaRecorder and audio lifecycle
- Check permission prompt completion after unmount, stream-track cleanup on every failure path, recorder callback detachment, and duplicate-start prevention.
- Bind each callback to the recorder instance that created it; late events from an old recorder must not mutate a newer recording's chunks, flags, refs, or UI.
- Check error and stop event ordering, final dataavailable handling, zero-byte output, MIME negotiation, and object URL revocation.
- Never claim browser or Android recording support based only on source inspection.

### PWA, browser, and Android
- Check installability metadata, service-worker scope/cache policy, stale asset behavior, offline claims, navigation/back behavior, and update lifecycle.
- Review responsive layouts, keyboard operation, focus handling, screen-reader labels, Arabic RTL, and large-screen behavior.
- Separate desktop browser emulation from physical Android verification; report which was actually run.

## Findings format
For each finding provide:
- Severity: Critical / High / Medium / Low.
- Exact file and line(s).
- Concrete failure scenario and user impact.
- Minimal safe remediation.
- Whether a regression test exists and whether it was executed.

Do not report speculative concerns as confirmed vulnerabilities. Do not approve a change solely because an AI reviewer found no issues. A human must validate important findings and final changes.

## Verification discipline
- Run focused tests first, then typecheck/lint/build and broader tests when the environment supports them.
- Use browser end-to-end testing for user journeys and physical Android testing for device-specific behavior.
- Record exact commands and outcomes. If tools or credentials are unavailable, mark the check as not run rather than implying success.
