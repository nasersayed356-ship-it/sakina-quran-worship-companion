// @vitest-environment node
import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  decryptSakinaBackup,
  encryptSakinaBackup,
  isEncryptedSakinaBackup,
} from "@/lib/backup-crypto";
import { BACKUP_FORMAT, BACKUP_VERSION, type SakinaBackup } from "@/lib/backup";

const sampleBackup: SakinaBackup = {
  format: BACKUP_FORMAT,
  version: BACKUP_VERSION,
  createdAt: "2026-12-04T08:00:00.000Z",
  localData: {},
  recordings: [],
  recordingDrafts: [],
};

beforeEach(() => vi.stubGlobal("crypto", webcrypto as unknown as Crypto));
afterEach(() => vi.unstubAllGlobals());

describe("SAKINA encrypted backup", () => {
  it("encrypts and decrypts a backup using the supplied password", async () => {
    const encrypted = await encryptSakinaBackup(sampleBackup, "a-long-unique-passphrase");
    expect(isEncryptedSakinaBackup(encrypted)).toBe(true);
    expect(encrypted).not.toContain("sakina.settings.v1");

    const restored = await decryptSakinaBackup(encrypted, "a-long-unique-passphrase");
    expect(restored).toEqual(sampleBackup);
  });

  it("rejects malformed backup payloads before encryption", async () => {
    const malformed = { ...sampleBackup, format: "not-a-sakina-backup" } as unknown as SakinaBackup;
    await expect(encryptSakinaBackup(malformed, "a-long-unique-passphrase"))
      .rejects.toThrow("صيغة النسخة الاحتياطية");
  });

  it("rejects a wrong password without returning plaintext", async () => {
    const encrypted = await encryptSakinaBackup(sampleBackup, "a-long-unique-passphrase");
    await expect(decryptSakinaBackup(encrypted, "a-different-passphrase"))
      .rejects.toThrow("كلمة المرور غير صحيحة أو الملف تالف");
  });

  it("rejects tampered ciphertext", async () => {
    const encrypted = await encryptSakinaBackup(sampleBackup, "a-long-unique-passphrase");
    const envelope = JSON.parse(encrypted) as { ciphertext: string };
    envelope.ciphertext = `${envelope.ciphertext[0] === "A" ? "B" : "A"}${envelope.ciphertext.slice(1)}`;
    await expect(decryptSakinaBackup(JSON.stringify(envelope), "a-long-unique-passphrase"))
      .rejects.toThrow("كلمة المرور غير صحيحة أو الملف تالف");
  });

  it("rejects passwords below the minimum length", async () => {
    await expect(encryptSakinaBackup(sampleBackup, "short"))
      .rejects.toThrow("لا تقل عن 12 حرفًا");
  });

  it("rejects unsupported KDF parameters instead of allowing a downgrade", async () => {
    const encrypted = await encryptSakinaBackup(sampleBackup, "a-long-unique-passphrase");
    const envelope = JSON.parse(encrypted) as { iterations: number };
    envelope.iterations = 1;
    await expect(decryptSakinaBackup(JSON.stringify(envelope), "a-long-unique-passphrase"))
      .rejects.toThrow("إصدار الملف غير مدعوم");
  });
});
