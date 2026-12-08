# MP3Quran v4 migration contract

**Review date:** 2026-12-08  
**Status:** API contract reviewed; production integration not enabled.

## Why v3 remains active

The current app uses `GET https://www.mp3quran.net/api/v3/reciters?language=ar` and expects `reciters[].moshaf[]`. Keep this stream-only path unchanged until a v4 adapter has fixtures from real responses, pagination tests, and browser integration checks. v3 remains documented as supported for existing integrations.

## v4 resource identity

The v4 model separates a reciter (person) from a recitation (one recording set with one riwayah and one style). Store the permanent string `code` for both reciter and recitation. Do not reuse v3 numeric IDs or treat v4 numeric IDs as stable identifiers.

A recitation is not identified by performer and surah alone. Preserve at least:
- reciter code;
- recitation code;
- riwayah code(s);
- style (`murattal`, `mujawwad`, `muallim`, `featured`, or `archival`);
- surah number;
- exact file tier (`original`, `mp3_64`, or `opus_48`).

This prevents collapsing distinct recordings, riwayat, teaching recitations, and quality variants.

## API contract to implement

- Catalogue: `GET /v4/reciters` and `GET /v4/recitations`; use `include=recitations` only where supported and paginate using the opaque `links.next` URL/cursor.
- Coverage: `coverage.surahs` is the source of truth. Never infer missing surahs from a total count.
- Single-file metadata: `GET /v4/recitations/{code}/surahs/{n}` returns ready file URLs and, for the original tier, documented `bytes` and `sha256` metadata.
- Bulk file metadata: `GET /v4/recitations/{code}/surahs?all=true` can provide per-file byte counts and hashes for verification.
- Missing surah: handle HTTP 404 as unavailable; do not invent a URL or silently substitute another recitation.
- Error handling: v4 uses real HTTP status codes and an `error` envelope; do not look for v3's `Errors` array.
- Caching: respect HTTP caching and ETag behavior; send `If-None-Match` when an ETag is available.
- Audio URLs: use only provider-returned URLs or validated templates from `audio.base` and `audio.files`. Enforce HTTPS and an explicit CDN hostname allowlist before requesting media.

## Download safety gates

API availability and SHA-256 metadata are technical integrity facilities, not proof of a right to redistribute or persist every recording. Before enabling downloads:
1. Confirm the current provider terms and any recording-specific restrictions.
2. Verify CDN CORS, redirects, range behavior, MIME type, content length, and hash behavior in supported browsers.
3. Download only after an explicit user action, with progress, cancel, retry, remove, quota handling, and no bulk auto-download.
4. Verify bytes and SHA-256 before marking a file complete or playable.
5. Keep downloaded recitations in a dedicated app-private media store, separate from personal memorization recordings and the static service-worker cache.
6. Test Android Chrome and desktop Chromium, including interrupted transfers, quota exhaustion, private browsing, and IndexedDB transaction failures.

## Scope boundary

This document records the migration contract only. It does not migrate the live player, implement an adapter, downloader, background transfer, or offline audio playback. Do not claim v4 integration or offline audio support until those code paths and tests exist.
