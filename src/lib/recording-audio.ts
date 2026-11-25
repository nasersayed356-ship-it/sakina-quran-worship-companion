/** Cross-browser representation for audio stored in IndexedDB. Older releases stored Blob values directly. */
export type StoredRecordingAudio = Blob | ArrayBuffer;

export function isStoredRecordingAudio(value: unknown): value is StoredRecordingAudio {
  return value instanceof Blob || value instanceof ArrayBuffer;
}

/** Normalizes legacy Blob rows and newer ArrayBuffer rows for playback/export. */
export function recordingAudioToBlob(value: unknown, mimeType = ""): Blob | null {
  if (value instanceof Blob) return value;
  if (value instanceof ArrayBuffer && value.byteLength > 0) {
    return new Blob([value], { type: mimeType || "application/octet-stream" });
  }
  return null;
}

export async function recordingAudioBytes(value: unknown): Promise<ArrayBuffer | null> {
  if (value instanceof Blob) return value.arrayBuffer();
  if (value instanceof ArrayBuffer) return value;
  return null;
}

export async function blobToStoredRecordingAudio(value: Blob): Promise<ArrayBuffer> {
  return value.arrayBuffer();
}

export function storedRecordingAudioSize(value: unknown): number {
  if (value instanceof Blob) return value.size;
  if (value instanceof ArrayBuffer) return value.byteLength;
  return 0;
}
