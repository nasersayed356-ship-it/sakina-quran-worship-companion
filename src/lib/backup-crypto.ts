import { z } from "zod";
import { MAX_BACKUP_PLAINTEXT_BYTES, parseSakinaBackup, serializeSakinaBackup, type SakinaBackup } from "@/lib/backup";

export const ENCRYPTED_BACKUP_FORMAT = "sakina-encrypted-backup";
export const ENCRYPTED_BACKUP_VERSION = 1;
export const BACKUP_KDF_ITERATIONS = 600_000;
export const BACKUP_PASSWORD_MIN_LENGTH = 12;
export const MAX_BACKUP_FILE_BYTES = 50 * 1024 * 1024;

const aad = new TextEncoder().encode(
  `${ENCRYPTED_BACKUP_FORMAT}:${ENCRYPTED_BACKUP_VERSION}:PBKDF2-SHA256:${BACKUP_KDF_ITERATIONS}:AES-GCM-256`,
);

const encryptedEnvelopeSchema = z.object({
  format: z.literal(ENCRYPTED_BACKUP_FORMAT),
  version: z.literal(ENCRYPTED_BACKUP_VERSION),
  kdf: z.literal("PBKDF2"),
  hash: z.literal("SHA-256"),
  iterations: z.literal(BACKUP_KDF_ITERATIONS),
  cipher: z.literal("AES-GCM-256"),
  salt: z.string().regex(/^[A-Za-z0-9+/]{22}==$/),
  iv: z.string().regex(/^[A-Za-z0-9+/]{16}$/),
  ciphertext: z.string().min(24).regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
}).strict();

type EncryptedEnvelope = z.infer<typeof encryptedEnvelopeSchema>;

function cryptoApi(): Crypto {
  const api = globalThis.crypto;
  if (!api?.subtle || !api.getRandomValues) {
    throw new Error("التشفير الآمن غير متاح في هذا المتصفح أو السياق؛ لم ننشئ ملفًا غير محمي.");
  }
  return api;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function validatePassword(password: string): void {
  const byteLength = new TextEncoder().encode(password).length;
  if (password.length < BACKUP_PASSWORD_MIN_LENGTH || byteLength > 1024) {
    throw new Error("استخدم كلمة مرور لا تقل عن 12 حرفًا ولا تتجاوز 1024 بايت.");
  }
}

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const api = cryptoApi();
  const material = await api.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return api.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: BACKUP_KDF_ITERATIONS },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function isEncryptedSakinaBackup(raw: string): boolean {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === "object" && value !== null &&
      "format" in value && value.format === ENCRYPTED_BACKUP_FORMAT;
  } catch {
    return false;
  }
}

export async function encryptSakinaBackup(backup: SakinaBackup, password: string): Promise<string> {
  validatePassword(password);
  const serialized = serializeSakinaBackup(backup);
  const plaintext = new TextEncoder().encode(serialized);
  if (plaintext.byteLength > MAX_BACKUP_PLAINTEXT_BYTES) {
    throw new Error("حجم النسخة أكبر من الحد الآمن البالغ 36 ميجابايت قبل التشفير؛ لم يتم إنشاء الملف.");
  }
  // Validate the complete payload before expensive key derivation or encryption.
  parseSakinaBackup(serialized);
  const api = cryptoApi();
  const salt = api.getRandomValues(new Uint8Array(16));
  const iv = api.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt);
  const encrypted = await api.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    plaintext,
  );
  const envelope: EncryptedEnvelope = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: ENCRYPTED_BACKUP_VERSION,
    kdf: "PBKDF2",
    hash: "SHA-256",
    iterations: BACKUP_KDF_ITERATIONS,
    cipher: "AES-GCM-256",
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  };
  return JSON.stringify(envelope);
}

export async function decryptSakinaBackup(raw: string, password: string): Promise<SakinaBackup> {
  if (new TextEncoder().encode(raw).byteLength > MAX_BACKUP_FILE_BYTES) {
    throw new Error("ملف النسخة يتجاوز الحد المدعوم البالغ 50 ميجابايت؛ لم نقرأ محتواه أو نغيّر البيانات.");
  }
  validatePassword(password);
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("ملف النسخة المشفّرة غير صالح.");
  }
  const parsed = encryptedEnvelopeSchema.safeParse(value);
  if (!parsed.success) throw new Error("بيانات التشفير أو إصدار الملف غير مدعوم؛ لم نغيّر أي بيانات.");
  try {
    const envelope = parsed.data;
    const key = await deriveAesKey(password, fromBase64(envelope.salt));
    const plaintext = await cryptoApi().subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(envelope.iv), additionalData: aad, tagLength: 128 },
      key,
      fromBase64(envelope.ciphertext),
    );
    if (plaintext.byteLength > MAX_BACKUP_PLAINTEXT_BYTES) {
      throw new Error("حجم محتوى النسخة يتجاوز الحد الآمن البالغ 36 ميجابايت؛ لم نغيّر أي بيانات.");
    }
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(plaintext);
    return parseSakinaBackup(decoded);
  } catch (error) {
    if (error instanceof Error && (
      error.message.startsWith("صيغة النسخة الاحتياطية") ||
      error.message.startsWith("حجم محتوى النسخة")
    )) throw error;
    throw new Error("تعذّر فك التشفير: كلمة المرور غير صحيحة أو الملف تالف. لم نغيّر أي بيانات.");
  }
}
