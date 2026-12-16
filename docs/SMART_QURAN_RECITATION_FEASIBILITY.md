# SAKINA Smart Recitation Engine — Feasibility and Verification Report

**Review date:** 2026-12-15  
**Status:** Research-only; conditional approval for an isolated prototype. Not approved for production integration.  
**Scope:** SAKINA's Android-installed PWA and desktop browser website. The current repository uses TanStack Start + Nitro with Cloudflare Workers compatibility; deployment is not verified. GitHub Pages is not treated as the active hosting target for this SSR application. No hosting change is authorized by this report.

## Executive decision

The strongest candidate found in this review is **Tilawa `@tilawa/core` v3**, not the older FastConformer model discussed in the initial scan.

**Recommendation: conditional GO for a separately gated prototype; NO-GO for production release today.**

Reasons:
- The upstream project publishes a browser runtime based on ONNX Runtime Web, a streaming recitation engine, explicit model checksums, a self-hosting/offline procedure, and an MIT SDK / CC BY 4.0 model licence.
- It is designed for Quran recitation and memorization feedback, not generic Arabic dictation.
- Its own documentation still says Android Chrome device performance has not been tested; desktop Chrome testing is described as headless macOS/Windows, while Edge, Firefox and Safari are not verified in the support matrix.
- Its published accuracy figures are developer-reported evaluations, not an independent SAKINA acceptance test. The v3 model card also documents false warnings, missed mistakes, limitations and evaluation caveats.
- Pronunciation/Tajweed checking is a separate opt-in mode and must not be presented as a certified Tajweed ruling or teacher replacement.

No dependency, model weights, Quran reference data, audio, or application code is added by this report.

## 1. Candidate identity — avoid mixing unrelated models

### Selected candidate
- Project: `yazinsai/tilawa`
- SDK: `@tilawa/core`
- Browser entry point: `@tilawa/core/web`
- Runtime: `onnxruntime-web`
- Current documented model family: v3; the repository README describes v3 and Pronunciation Mode in its 2.4 release notes.
- SDK code licence: MIT.
- v3 model weights licence: CC BY 4.0; attribution required: **Tilawa (tilawa.dev)** and applicable source notices.
- Reference: Hafs Uthmani text derived from Tanzil. The model card says the v3 reference received six ayah transcription fixes; it must be compared against SAKINA's approved Quran dataset before any use.

### Do not confuse with
The separate `muhdur/tilawi-fastconformer-quran` ONNX model (88 MB, CC BY 4.0) and its earlier `@tilawi/quran-asr` stack are not the same product/version as the current `yazinsai/tilawa` v3 engine. Do not combine their model sizes, benchmark figures, APIs, or platform claims.

## 2. Capability and limits

| Capability | Upstream status | SAKINA decision |
|---|---|---|
| Follow recitation word by word | Supported by engine | Prototype, then verify |
| Detect wrong / omitted / added words | Supported | Prototype with uncertainty state |
| Detect skipped passages | Supported | Prototype; test repeated and similar ayat |
| Free recitation / find location | Supported | Test separately from declared-passage mode |
| Pronunciation / Tajweed | Opt-in Pronunciation Mode in v3 | Disabled until independent specialist review |
| Riwayah | Hafs reference only | Hafs only in first prototype |
| Children's voices | Not evaluated | Out of scope |
| Very fast hadr | Not evaluated / reduces accuracy | Out of scope |
| Teacher certification or grading | Explicitly out of scope | Never claim or implement as certification |
| Audio privacy | Audio processed locally per upstream docs | Verify network behavior; disable telemetry |
| Offline after first download | Browser Cache API supported | Verify cache persistence and airplane-mode behavior |

Warnings must be shown as **possible differences**, never as definitive judgments. If the engine reports ambiguous, lost, or uncertain, SAKINA must show “لم أتمكن من التحقق بوضوح” and must not mark an ayah/word as wrong.

## 3. Published accuracy — what the numbers do and do not prove

The upstream v3 model card reports:
- 388 held-out learner clips in declared-passage mode: 98.3% precision and 81.4% recall for Full; 98.3% precision and 82.9% recall for Lite.
- The same declared-passage evaluation reports one false positive and zero false warnings on the listed clean-word subset.
- 233-clip gold phoneme benchmark: PER 7.04% Full / 7.35% Lite.
- 159 learner clips (QDAT): PER 2.39% Full / 2.68% Lite.
- 197.5-minute alignment benchmark: overall PER 10.83% Full / 10.97% Lite.
- 7.5 hours of continuous clean recitation: 34 raw warnings Full (21 excluding a subsequently fixed skip-burst bug) / 23 Lite.
- The model card records later engine fixes after the locked holdout run. Therefore, results must be rechecked against the exact pinned SDK/model version chosen for SAKINA.

Interpretation:
1. High precision does not mean all memorization mistakes are caught; recall around 81–83% means some errors can be missed in that particular evaluation.
2. A clean benchmark result does not establish accuracy for every Egyptian phone, microphone, room, age, recitation speed, or learner.
3. Upstream results are not independent third-party certification and are not SAKINA test results.
4. No percentage may be advertised by SAKINA until our own frozen test set, protocol, device matrix, and expert review are complete.

## 4. Platform verification and current hosting boundary

### Browser/PWA
Upstream support matrix documents:
- Browser runtime is supported in principle.
- Microphone capture requires HTTPS or localhost, plus `getUserMedia` and `AudioWorklet`.
- WebAssembly SIMD and `BigInt64Array` are required for the documented WASM backend.
- Cache API is used to persist model assets; without it the model falls back to memory and downloads again on reload.
- WebCrypto is used for SHA-256 download verification.
- Chrome on Android: **not yet tested on a device** in the upstream support matrix.
- Desktop Chrome on macOS/Windows: upstream reports a headless Chrome test; Edge, Firefox, Safari and real end-user desktop combinations are not verified there.
- Multiple WASM threads require SharedArrayBuffer and cross-origin isolation headers. One thread is the safe baseline and does not require those extra headers.

### SAKINA hosting
- The current codebase uses TanStack Start + Nitro with Cloudflare Workers compatibility. The build target is not proof of a deployed production origin; verify the actual Worker and asset-serving path before any model integration.
- Verify the exact Cloudflare Worker/Nitro asset path, MIME types, cache headers, request limits, and browser storage on the real deployed origin. Public assets may be served outside the SSR response wrapper.
- For strict offline operation without calls to Tilawa's host, self-host the pinned model, reference and ONNX WASM runtime files under SAKINA's own static asset path, or prove an explicitly approved alternative. Do not rely on a third-party asset host silently.
- Upstream's v3 Lite model is 24,869,045 bytes (about 24.9 MB), Full is 68,114,094 bytes (about 68.1 MB), and the reference file is about 8.5 MB; ONNX runtime files add more. These are not the total download size.
- Browser storage can be evicted. Offline readiness cannot be inferred merely from a successful first load.
- Do not assume the current Worker deployment sends cross-origin isolation headers (COOP/COEP). Start with the documented single-thread WASM path unless a real deployment test proves otherwise.

## 5. Privacy and telemetry

The upstream SDK README documents anonymous usage telemetry by default (session counts/duration, app identifier, SDK/model versions, load/inference errors, random install identifier); it says audio, words and Quran positions are not sent. The SDK exposes `telemetry: false`.

SAKINA requirements:
- Explicitly set `telemetry: false`.
- No audio upload, server transcription, account linkage, or analytics of recited words.
- No recording persistence unless the user explicitly saves a session.
- Microphone permission is requested only after the user taps the recitation control.
- Stop microphone tracks and dispose sessions/runtime on exit, navigation, permission loss, or error.
- Provide a visible privacy explanation and a delete-session-data action.
- Verify network requests with browser developer tools during testing; do not rely only on a privacy statement.

## 6. Quran text integrity and source alignment

- The engine must compare against SAKINA's existing approved Quran database; it must never generate, rewrite, normalize, or replace the Mushaf text displayed by SAKINA.
- Upstream reference is Hafs and Tanzil-derived. Before use, compare all 6,236 ayah records and token/word segmentation against the exact SAKINA Quran dataset/version, including basmala, waqf/ibtida variants, ayah boundaries, Uthmani orthography and repeated/mutashabih passages.
- Any upstream reference discrepancy is a blocking issue until explained and resolved by the Quran content reviewer.
- Preserve the existing Quran data and its attribution notices; do not overwrite it with the engine's reference file.
- No support for Warsh, Qalun, or other riwayat should be implied.

## 7. Tajweed and scholarly safeguards

The v3 project documents an opt-in Pronunciation Mode for selected features such as harakat, confusable letters, shadda, obligatory madd, tafkheem, ghunna and qalqalah. Its own model card still describes limitations and says warnings are prompts, not verdicts.

For SAKINA:
- Initial prototype should test memorization tracking only; keep Pronunciation Mode off.
- Tajweed mode requires a separate test set, rule-by-rule definitions, recognized exceptions, waqf/ibtida handling, and review by qualified Quran/Tajweed specialists.
- Do not state “صحيح التجويد” or “خطأ تجويدي مؤكد” based solely on the model.
- Never penalize a valid recitation variant, optional madd, accepted waqf, or self-correction.
- Present possible issues with replay/context and a route to review with a teacher.

## 8. Required SAKINA verification plan

### Gate A — source and supply-chain pinning
- Pin an exact SDK version, model IDs/versions, runtime version, reference version and source commit.
- Record the exact MIT / CC BY 4.0 notices and attribution in the app's third-party notices.
- Verify every downloaded asset against the published byte length and SHA-256 manifest.
- Review package dependencies, build scripts, licenses, network endpoints and telemetry configuration.
- Do not download or commit model weights until the prototype is approved.

### Gate B — Quran reference audit
- Compare all 6,236 ayat against SAKINA's approved Quran source.
- Produce a machine-readable difference report and human-review every difference.
- Test repeated ayat, similar endings, basmala, short ayat, starts/stops and legal waqf/ibtida.
- Zero unresolved Quran text differences are required before integration.

### Gate C — independent recitation test corpus
Build a consented and rights-cleared test set with qualified human references. Include:
- Multiple adult reciters and learners, Egyptian and other Arabic accents, different voices and recording devices.
- Quiet rooms, background noise, echo, near/far microphone, clipped audio and low volume.
- Correct recitation, substitutions, omissions, additions, skipped lines, self-corrections, repetitions, pauses and near-identical ayat.
- Normal speed first; hadr and children's voices remain excluded unless separately tested.
- Split by reciter/person, not random clips from the same speaker, to avoid speaker leakage.
- Have two qualified reviewers independently label the audio and resolve disagreements before scoring.

Report at minimum:
- False warnings per 5 minutes of correct recitation.
- Precision and recall by error class.
- Miss rate and uncertain/no-result rate.
- Word/ayah tracking accuracy and time-to-lock.
- Results by device, reciter, noise condition and declared/free-recitation mode.
- Confidence intervals and raw sample counts; never publish a single aggregate score alone.

### Gate D — actual device and offline tests
- Android Chrome PWA on representative low-, mid- and high-memory phones, including the user's real target phone before claiming compatibility.
- Desktop Chrome and Edge on Windows; Firefox and Safari only if later declared supported.
- First-load progress, cancellation, reload, app update, cache eviction, storage persistence, airplane mode, microphone denial, interrupted audio, background/foreground, low storage, and long session.
- Confirm no audio or recitation text leaves the device; confirm telemetry is disabled.
- Record peak memory, battery/heat, latency and crash behavior.
- The app must remain usable if the model is unavailable: reading and existing memorization tools continue normally.

### Gate E — release acceptance
No production enablement until all gates pass, Quran/Tajweed reviewers sign off on the relevant scope, and the user approves the reviewed PR. A staged opt-in feature flag is required; no silent replacement of existing memorization behavior.

## 9. Immediate next engineering step

Create an isolated proof-of-concept branch or test harness (not the production app) that:
1. Pins `@tilawa/core` and ONNX Runtime Web to exact versions.
2. Loads the Lite v3 model with `telemetry: false`.
3. Runs a small, rights-cleared test set on desktop Chrome and a real Android Chrome device.
4. Checks microphone lifecycle, word events, uncertainty states, model checksums, memory and offline cache.
5. Produces reproducible logs and a pass/fail report.

Do not begin with the Tajweed mode, multiple riwayat, audio downloads, or a broad UI redesign.

## 10. Sources reviewed

- Tilawa repository and current SDK README: https://github.com/yazinsai/tilawa
- Browser/platform support matrix: https://github.com/yazinsai/tilawa/blob/main/docs/support.md
- v3 model card, evaluation, limitations and licence: https://github.com/yazinsai/tilawa/blob/main/docs/model-card.md
- Self-hosting and fully-offline instructions: https://github.com/yazinsai/tilawa/blob/main/docs/self-hosting.md
- Tilawa v2 technical announcement (historical v2 figures only): https://tilawa.dev/blog/tilawa-v2
- Separate older FastConformer Quran model (not selected): https://huggingface.co/muhdur/tilawi-fastconformer-quran

---
**Final status:** promising candidate; conditional prototype only. No production integration, no model assets added, no Quran data replaced, no hosting changed, and no deployment performed.
