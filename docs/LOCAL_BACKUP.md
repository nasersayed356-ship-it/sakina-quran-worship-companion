# SAKINA local backup format

## Encrypted export (current settings flow)

New exports are wrapped in `sakina-encrypted-backup` version 1. The browser encrypts the complete versioned backup locally before download:

- AES-256-GCM authenticated encryption with a 96-bit random IV and 128-bit authentication tag.
- PBKDF2-HMAC-SHA-256 with 600,000 iterations and a fresh 128-bit random salt derives the encryption key.
- The envelope authenticates its format/version/algorithm parameters as AES-GCM additional authenticated data. Unsupported or downgraded parameters are rejected.
- The user-supplied passphrase is not stored by SAKINA and is cleared from the settings form after the operation. A passphrase of at least 12 characters is required.
- A wrong passphrase or modified ciphertext fails authentication before any restore operation starts.

Users must keep the passphrase separately. It cannot be recovered by SAKINA. The browser must provide Web Crypto in a secure context; if unavailable, export fails closed and does not fall back to an unencrypted export. To reduce memory-exhaustion risk on phones, plaintext is limited to 36 MiB before encryption and the encrypted JSON file is limited to 50 MiB on import.

## Inner backup format (version 1)

The encrypted payload contains the versioned JSON backup described below. The parser continues to accept legacy unencrypted version-1 JSON files for portability, but the UI warns before restoring one. New exports must always be encrypted.

The versioned JSON backup includes only the app-owned local keys below:

- `sakina.settings.v1` (including the saved prayer-location coordinates, if present)
- `sakina.quran.reading.v1`
- `sakina.khatma.v1`
- `sakina.tasbih.v1`
- `sakina.memorization.review.v1`
- `sakina.adhkar.waking.v1` (daily waking-adhkar completion progress)
- `sakina.quran.notes.v1` (validated verse-linked study notes; corrupt notes stop export rather than being omitted)
- `sakina.adhkar.daily.v1` (validated morning/evening progress history; corrupt data stops export)
- Completed memorization recordings: validated metadata plus the original audio Blob encoded as Base64
- In-progress memorization recording drafts: validated draft metadata plus every ordered, non-empty audio chunk encoded as Base64; orphaned, duplicate, corrupt, or incomplete draft data stops export rather than being silently omitted

Authentication credentials and session tokens (including Supabase/preview authentication storage), server-side records, Quran source files, cached application assets, and browser history are not exported. Authentication state is intentionally excluded: restoring a backup must not copy a login session or credentials to another browser or device.

## Safety rules

- Export stops if any supported local dataset or recording metadata/audio pair is corrupt or incomplete. It must not silently create a partial backup.
- The import parser validates the format version, every supported local dataset, completed-recording metadata, draft metadata, chunk counts, verse ranges, and Base64 syntax before changing storage.
- Restore is merge-only: an existing local-storage key is skipped; an existing recording ID in either IndexedDB store is skipped. Existing values are never overwritten.
- Completed recording metadata and audio are imported together in one IndexedDB read/write transaction. A failed request aborts that transaction.
- Draft metadata and its ordered audio chunks are validated and imported without overwriting existing draft IDs. Draft import reports the exact IDs it added so a later failure can attempt to remove only those newly added drafts.
- Newly added local-storage keys are rolled back on a later restore failure where the browser permits removal. This is best-effort because localStorage and IndexedDB cannot share one atomic transaction.
- The restore flow asks for confirmation and reloads the app after a successful import so in-memory settings are reloaded.

## User guidance

The encrypted file can still be large because audio is Base64-encoded before encryption, and files above the documented size limits are rejected. It may contain personal settings, including a saved location, and personal voice recordings. Keep both the file and passphrase private, and store a second copy outside the device. A backup is a user-controlled portability copy; it does not replace a separate cloud backup or guarantee browser storage cannot be evicted.

## Browser storage durability

The app may offer a user-triggered `navigator.storage.persist()` request where supported. A granted request reduces automatic eviction risk but does not prevent the user or operating system from deleting site data, device loss, or storage corruption. Users should keep encrypted backup files in a separate trusted location. The browser decides whether to grant persistence.
