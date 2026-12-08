import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  decryptBuffer,
  decryptJson,
  encryptBuffer,
  encryptJson,
  generateDEK,
  generateRecoveryKey,
  scrubBuffer,
  unwrapDEK,
  wrapDEK,
} from '../src/crypto/engine.js';
import {
  listBackups,
  readCollection,
  readVaultBlob,
  writeCollection,
  writeVaultBlob,
} from '../src/storage/atomicStore.js';

describe('DayMark Crypto Engine', () => {
  it('encrypts and decrypts JSON envelopes with AES-256-GCM', () => {
    const dek = generateDEK();
    const sample = [{ id: '1', title: 'Secret diary note', count: 42 }];
    const envelope = encryptJson(sample, dek);

    assert.equal(envelope.v, 1);
    assert.ok(envelope.iv);
    assert.ok(envelope.authTag);
    assert.ok(envelope.ciphertext);

    const restored = decryptJson<typeof sample>(envelope, dek);
    assert.deepEqual(restored, sample);

    // Tampered ciphertext must fail authentication
    const tampered = { ...envelope, ciphertext: Buffer.from('tampered').toString('base64') };
    assert.throws(() => decryptJson(tampered, dek));
    scrubBuffer(dek);
  });

  it('wraps and unwraps DEK using password and recovery key (fast test iterations)', async () => {
    const dek = generateDEK();
    const recoveryKey = generateRecoveryKey();
    assert.match(recoveryKey, /^DM-[0-9A-F]{4}(-[0-9A-F]{4}){5}$/);

    const wrappedPwd = await wrapDEK(dek, 'StrongPass!123', 1000);
    const wrappedRec = await wrapDEK(dek, recoveryKey, 1000);

    const unwrappedFromPwd = await unwrapDEK(wrappedPwd, 'StrongPass!123');
    const unwrappedFromRec = await unwrapDEK(wrappedRec, recoveryKey);

    assert.deepEqual(unwrappedFromPwd, dek);
    assert.deepEqual(unwrappedFromRec, dek);

    await assert.rejects(() => unwrapDEK(wrappedPwd, 'WrongPassword'));

    scrubBuffer(dek);
    scrubBuffer(unwrappedFromPwd);
    scrubBuffer(unwrappedFromRec);
  });

  it('encrypts and decrypts binary buffers', () => {
    const dek = generateDEK();
    const raw = Buffer.from('SECRET_ENV_KEY=super-secret-value\n', 'utf8');
    const { iv, authTag, ciphertext } = encryptBuffer(raw, dek);
    const decrypted = decryptBuffer(iv, authTag, ciphertext, dek);
    assert.deepEqual(decrypted, raw);
    scrubBuffer(dek);
  });
});

describe('DayMark Atomic Storage & Rolling Backups', () => {
  it('writes encrypted collections atomically and maintains up to 5 rolling backups', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'daymark-test-'));
    const dek = generateDEK();
    try {
      for (let i = 1; i <= 7; i++) {
        await writeCollection(tmpDir, 'projects', [{ id: `${i}`, name: `Proj ${i}` }], dek);
        await new Promise((r) => setTimeout(r, 15));
      }
      const latest = await readCollection<{ id: string; name: string }>(tmpDir, 'projects', dek);
      assert.equal(latest.length, 1);
      assert.equal(latest[0].name, 'Proj 7');

      const backups = await listBackups(tmpDir);
      const projBackups = backups.filter((b) => b.name.startsWith('projects.enc.'));
      assert.equal(projBackups.length, 5);

      const blobData = Buffer.from('PRIVATE KEY MATERIAL');
      await writeVaultBlob(tmpDir, 'blob-1', blobData, dek);
      const readBlob = await readVaultBlob(tmpDir, 'blob-1', dek);
      assert.deepEqual(readBlob, blobData);
    } finally {
      scrubBuffer(dek);
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
