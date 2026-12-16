# SAKINA Smart Quran Recitation & Memorization Assistant

Status: proposed feature specification; not implemented or released.
Reference: feature study of smart recitation workflows, including offline speech recognition.
Target platforms: Android PWA/installed web app and desktop browser, subject to verified runtime support.

## Product goal

Extend SAKINA's existing Quran reader and memorization studio with a trustworthy recitation companion that helps a learner rehearse, identify likely word-level differences, revisit weak passages, and track revision progress. The feature must complement—not replace—a qualified Quran teacher and must never present automated speech recognition as a definitive tajwid ruling.

## Scope and user experience

1. **Choose a session**
   - Select a surah, ayah range, saved reading position, memorization plan, or a random review set drawn from the learner's own completed material.
   - Allow the learner to begin from a spoken passage only when the recognition engine can identify the location with a confidence threshold; otherwise ask the learner to choose the starting ayah.
   - Offer listen-first, hidden-text test, guided recitation, and repeat-after-reciter modes.

2. **Word-level feedback**
   - Align recognized speech to the verified Quran text and show likely omissions, substitutions, repetitions, and uncertain words.
   - Distinguish a confidently detected lexical mismatch from a low-confidence recognition result. Use “غير واضح — أعد القراءة” rather than marking a learner wrong when confidence is insufficient.
   - Never silently modify, normalize, or replace Quran text. Display canonical text from SAKINA's approved Quran dataset only.
   - Do not claim precise harakat, makharij, sifaat, or tajwid diagnosis unless a separately validated specialist model supports that exact feedback. Online-only vowel feedback must be labelled as such if that is the validated capability.

3. **Targeted revision**
   - Let the learner replay and repeat the missed word, ayah, or short passage.
   - Create a private review queue from confirmed mistakes, with spaced repetition and user-controlled deletion.
   - Track attempts, completed revisions, and confidence/uncertain events transparently; do not invent accuracy percentages or progress.

4. **Reciter support**
   - Where rights permit, play a selected licensed reciter as a reference before or after the learner's attempt.
   - Keep reciter audio and speech-recognition feedback separate. A reciter recording is not a reference transcript source.
   - Respect the existing reciter catalogue, verified attribution, and per-reciter/per-riwaya distinctions.

5. **Personal progress**
   - Show the learner's revision history, difficult ayat, daily target, streak only when calculated from real completed sessions, and progress by surah.
   - Save progress locally first. Synchronize only when online and authenticated, with clear user consent and conflict-safe merge behavior.

## Offline-first requirements

- Investigate an on-device speech-recognition engine that can be licensed and packaged for the supported Android and desktop environments. Download/install the model once, show its size, language/recitation support, version, and storage use, and allow removal.
- The offline promise applies only after the engine and required language/acoustic model have been successfully downloaded and verified. Do not imply that the first install works offline.
- Core offline session flow: open Quran text from local cache, record through an explicit microphone permission, run on-device recognition, show feedback, and save session results locally.
- Queue optional backup/synchronization until connectivity returns. Never upload raw recordings by default; make any upload explicit, optional, purpose-limited, and revocable.
- If the device/browser does not support the engine, provide a clearly labelled guided/listening mode and explain that automatic feedback requires a supported engine or connection.
- Test storage quotas, interrupted downloads, app restarts, airplane mode, model updates, low-storage devices, and recovery after failed downloads.

## Privacy and safety

- Request microphone access only when the learner starts a recording session and explain why it is needed.
- Process audio locally by default. Do not retain raw recordings unless the learner explicitly chooses to save them.
- Provide controls to review and delete recordings, transcripts, session history, downloaded models, and queued sync data.
- Do not send audio, transcripts, precise location, or personal learning history to third parties without clear informed consent.
- Keep secrets and privileged server credentials out of client code. Enforce authenticated, user-scoped access for any cloud backup.
- Do not use learner audio to train models without separate explicit consent.

## Accuracy, Quran integrity, and scholarly review

- Use SAKINA's already approved Quran text dataset as the sole display/alignment reference; preserve the verified Uthmani orthography and verse identifiers.
- Build a test corpus reviewed by qualified Quran teachers, covering different voices, ages, accents, speeds, pauses, breath breaks, common recitation variants, and supported riwayat.
- Validate false-positive and false-negative rates separately for omissions, substitutions, repetitions, and location detection. Publish measured limitations in the UI/help page.
- A speech model may report likely word alignment only. Tajwid, makharij, sifat, and harakat judgements require dedicated validation by qualified specialists for every supported recitation.
- Never label a learner's recitation “correct” in an absolute religious or scholarly sense. Use scoped language such as “مطابقة الكلمات بحسب قدرة المحرك” and recommend teacher review.
- Any additional riwaya must be explicitly supported by the Quran text, audio, alignment, and test corpus; do not infer riwaya from the learner's voice.

## Matn memorization (separate later phase)

Potential later library: Al-Shatibiyyah, Al-Durrah, Al-Jazariyyah, and Tuhfat al-Atfal.
- Treat this as a separate content and alignment package, not as Quran text.
- Obtain permission or confirm public-domain/licensing status for the exact edition, annotations, audio, and explanatory material.
- Select and document one verified base edition per matn; record edition metadata and reviewer approval.
- Do not enable automated correction until each matn has reliable line/hemistich segmentation, pronunciation coverage, and a teacher-reviewed test set.
- Do not mix poem wording, variants, or explanatory notes into the Quran database.

## Technical architecture proposal

- Add a provider interface so the UI is independent of a specific speech engine.
- Keep the existing Quran reader and memorization studio as the source of navigation and learner progress; integrate rather than duplicate them.
- Separate modules for: model manager, microphone/session lifecycle, on-device inference adapter, Quran text aligner, feedback classifier, local session store, and optional sync queue.
- Store only necessary session metadata in the local database; store audio blobs only with explicit user selection and retention controls.
- Feature-flag the automatic feedback engine. The guided/manual memorization experience must remain usable when the engine is unavailable.
- Do not introduce a native Android wrapper, new hosting platform, or architecture migration solely for this feature. Any platform change requires a separate reviewed proposal.

## Delivery phases and acceptance gates

### Phase 0 — feasibility and rights (no user-facing claims)
- Inventory the existing memorization studio, recording lifecycle, local persistence, PWA caching, and current Quran dataset.
- Compare candidate on-device engines for Arabic Quranic recitation, model size, supported devices/browsers, latency, licensing, privacy, and commercial redistribution rights.
- Produce a documented decision: adopt a licensed engine, build a limited prototype, or defer automatic offline recognition if quality/rights are inadequate.

### Phase 1 — guided memorization foundation
- Reuse existing Quran navigation, saved position, reciter playback, and recording capabilities.
- Add session types, hidden-text mode, replay, and local review queue without claiming automatic error detection.
- Acceptance: no Quran text changes; data survives app restart; all controls work on Android and desktop browsers.

### Phase 2 — controlled recognition prototype
- Enable one engine and one explicitly supported recitation configuration behind a feature flag.
- Test a teacher-reviewed corpus and report measured error classes, uncertainty behavior, latency, and supported devices.
- Acceptance: uncertain speech is never confidently mislabelled; no audio upload; airplane-mode tests pass after model download.

### Phase 3 — offline release
- Add model download, integrity/version checks, progress, cancellation, removal, and recovery.
- Acceptance: first download requires connectivity; after successful download, supported devices complete a full session in airplane mode and preserve results after restart.

### Phase 4 — validated learning feedback
- Add targeted revision and carefully scoped word-level feedback.
- Add tajwid/harakat feedback only after separate specialist validation and explicit disclosure of online/offline availability.
- Acceptance: documented teacher review, measured false-positive/negative rates, accessibility, privacy, and regression tests.

### Phase 5 — verified matn library
- Add matn packages individually after edition rights, text, audio, segmentation, and scholarly review are approved.

## Required test matrix

- Android Chrome installed PWA and browser tab; desktop Chrome/Edge and other supported browsers.
- First run online, model download interruption/resume, airplane mode after installation, offline cold start, restart, cache eviction, low storage, and model update/rollback.
- Microphone denied, revoked mid-session, unavailable, busy, and interrupted.
- Different reciters/riwayat only where explicitly supported; noisy room, quiet room, fast/slow recitation, pauses, repeated words, and partial ayat.
- Quran text integrity tests, local data persistence, privacy checks, sync conflicts, and deletion verification.

## Non-goals and release restrictions

- No copying proprietary code, model weights, audio, or content from another app.
- No claim of “first”, “perfect”, “100% accurate”, or full tajwid correction without independently verified evidence.
- No automatic deployment, PR merge, production release, or hosting/DNS change as part of this specification.
- This document records an approved product requirement for review; it does not mean the feature has been implemented.
