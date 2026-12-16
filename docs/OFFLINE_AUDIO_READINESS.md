# Offline recitation downloads — implementation gate

Status: design and source review only. No download UI, background download, audio cache, or offline playback is claimed to exist.

## Existing implementation boundary

- The current catalogue and player use the MP3Quran v3 Arabic reciter endpoint and build one MP3 URL per available surah in `src/lib/recitations.ts`.
- The player streams directly through an HTML audio element. It does not save a downloaded recitation for offline use.
- The current service worker intentionally excludes audio, media range requests, API responses, and dynamic pages from its static cache.
- Personal voice recordings are stored in the separate `sakina.memorization.v1` IndexedDB database. Downloaded public recitations must not be mixed with, exported as, or treated as personal recordings.
- The adhan library currently links to third-party source pages. A link or a source page's own download button is not an in-app SAKINA download.

## Recommended source contract for a future downloader

Use the documented MP3Quran v4 recitation resources for download metadata, while retaining the current v3 playback path until a separately reviewed migration is complete.

The current v4 documentation describes:
- Stable recitation codes rather than relying on numeric IDs.
- A per-surah resource that returns original / lower-bitrate file variants and, for original files, byte length and SHA-256 metadata.
- A recitation-wide surah listing that can return byte sizes and SHA-256 hashes for validating a local file.
- Explicit 404 behavior when a surah is unavailable and HTTP range support on audio files.

Important interpretation: the API documentation labels its own OpenAPI specification as UNLICENSED; that label is not an audio-content license. The v4 endpoint and its download examples establish technical capability, not by themselves permission to redistribute every recording or to re-host audio. Keep source attribution and the provider's current content terms attached to every item. Do not add adhan or archival recordings to this downloader until each item's reuse/download conditions are separately checked.

Reference: https://docs.mp3quran.net/index.html

## Storage architecture

- Store explicitly downloaded public recitations in a new, separate IndexedDB database (for example, `sakina.offline-media.v1`), not in the static service-worker cache and not in the personal-recording database.
- Store a record per recitation + surah + exact file variant: stable recitation code, surah number, source URL, source/provider, file variant, MIME type, byte size, expected SHA-256 (when supplied), actual verified SHA-256, download timestamp, and content-rights/source note.
- Use a deterministic composite key. Do not key by reciter name alone: one reciter may have multiple riwayat, moshaf types, or distinct recordings of the same surah.
- A completed download is visible to the player only after the entire response is received, its status/MIME/size are validated, its checksum matches when the provider supplies one, and the IndexedDB transaction commits.
- Keep partial/incomplete files out of the playable library. A cancelled or failed download must not replace an existing verified copy.
- Do not store authenticated responses, arbitrary URLs, adhan recordings, or user voice recordings in this store.

## Download UX and safeguards

1. Download only after a direct user action. No automatic bulk download on install, app launch, or network recovery.
2. Start with one surah per action; show the selected reciter, riwayah/moshaf, surah, quality, estimated size, and remaining storage estimate before confirmation.
3. Use `navigator.storage.estimate()` as an estimate only. Check available quota before and after each download; handle quota errors without deleting user data.
4. Offer `navigator.storage.persist()` only through a clear user-initiated explanation. A granted persistence request is not guaranteed on every browser.
5. Use a single-download queue initially. Provide progress, cancel, retry, remove-download, and storage-usage controls. Do not promise resumable downloads until Range/ETag behavior is tested against the actual CDN.
6. Prefer the smallest supported format only after confirming browser decoding support. Never silently replace a user's selected quality.
7. Download through a strict HTTPS host allowlist derived from validated provider metadata. Reject redirects to unexpected origins, non-audio MIME types, partial responses when a full file is expected, and mismatched lengths or hashes.
8. Do not rely on Cache Storage's static-asset eviction policy for user-selected downloads. The user must be able to inspect and remove each saved item.
9. When offline, prefer a verified local copy; otherwise show a clear offline message and do not silently fall back to a different recitation or riwayah.
10. Provide a clear statement that downloaded files remain on this device and can be removed by the user or by browser storage clearing. No cross-device sync is implied.

## Required tests before release

- Parse v4 metadata for valid and invalid recitation codes, missing surahs, byte lengths, hashes, variants, MIME types, and unsafe URLs.
- Test small and large file downloads, incorrect Content-Length, truncated body, incorrect SHA-256, non-audio content, redirects, CORS failures, network loss, cancellation, retry, and duplicate download behavior.
- Simulate quota exhaustion and IndexedDB transaction abort. Verify existing completed files remain intact and incomplete records are never playable.
- Verify storage estimate/persistence unsupported cases and private browsing / storage eviction behavior.
- Verify the player chooses the exact saved recitation and variant while offline, and that deleting a download never deletes a personal recording or another recitation.
- Test desktop Chromium and Android Chrome installed PWA, including low-storage devices, screen lock, app restart, and offline playback.
- Confirm the provider's current terms and each recording's reuse conditions before enabling downloads in production.

## Release gate

Do not advertise "download the whole Quran", "offline audio", "offline adhan", background download, or guaranteed storage durability until the relevant source rights, implementation, and real-device tests above have passed. The current app remains a streaming player with a static offline fallback page.

## Isolated metadata adapter added — 2026-12-08

- Added `src/lib/mp3quran-v4.ts` as a read-only metadata parser for the documented v4 response envelopes.
- It stores the permanent recitation code, riwayah codes, style, explicit completeness flag, and the actual `coverage.surahs` list. It does not store numeric IDs as identity and does not infer missing surahs.
- It parses the per-surah `files` variants (`original`, `mp3_64`, `opus_48`) and accepts URLs only from the exact HTTPS `cdn.mp3quran.net` origin.
- It retains byte length, SHA-256, and bitrate metadata when valid. Missing or malformed size/hash values remain null and must not be treated as verified download metadata.
- Added `src/test/mp3quran-v4.test.ts` covering stable codes, distinct recordings/styles, malformed/duplicate rows, coverage, CDN origin, hash/size validation, variants, and surah response matching.
- This adapter is intentionally not wired into the live catalogue or player. No network fetch, file download, IndexedDB storage, offline playback, or rights grant is implemented by this change. The v3 playback path remains unchanged.
- Source schema references: https://docs.mp3quran.net/index.html and https://docs.mp3quran.net/migrating-from-v3
