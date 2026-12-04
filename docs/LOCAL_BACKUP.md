# SAKINA local backup format

## Scope (version 1)

The versioned JSON backup includes only the app-owned local keys below:

- `sakina.settings.v1` (including the saved prayer-location coordinates, if present)
- `sakina.quran.reading.v1`
- `sakina.khatma.v1`
- `sakina.tasbih.v1`
- `sakina.memorization.review.v1`
- Memorization recordings: validated metadata plus the original audio Blob encoded as Base64

Authentication credentials, session tokens, server-side records, Quran source files, cached application assets, and browser history are not exported.

## Safety rules

- Export stops if any supported local dataset or recording metadata/audio pair is corrupt or incomplete. It must not silently create a partial backup.
- The import parser validates the format version, every supported local dataset, recording metadata, and Base64 syntax before changing storage.
- Restore is merge-only: an existing local-storage key is skipped; an existing recording ID in either IndexedDB store is skipped. Existing values are never overwritten.
- Recording metadata and audio are imported together in one IndexedDB read/write transaction. A failed request aborts that transaction.
- Newly added local-storage keys are rolled back on a later restore failure where the browser permits removal. This is best-effort because localStorage and IndexedDB cannot share one atomic transaction.
- The restore flow asks for confirmation and reloads the app after a successful import so in-memory settings are reloaded.

## User guidance

Backup files can be large because audio is Base64-encoded in JSON. They are not encrypted and may contain personal settings, including a saved location, and personal voice recordings. Users should keep the file private and store a second copy outside the device. A backup is a user-controlled portability copy; it does not replace a separate cloud backup or guarantee browser storage cannot be evicted.
