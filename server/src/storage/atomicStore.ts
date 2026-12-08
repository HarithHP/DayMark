import fs from 'node:fs/promises';
import path from 'node:path';
import {
  decryptBuffer,
  decryptJson,
  encryptBuffer,
  encryptJson,
} from '../crypto/engine.js';
import type {
  CollectionName,
  EncryptedEnvelope,
  MetaFile,
} from '../types/index.js';

const MAX_BACKUPS_PER_FILE = 5;

async function rotateBackup(dbDir: string, filePath: string, backupPrefix: string): Promise<void> {
  try {
    await fs.access(filePath);
  } catch {
    return; // File does not exist yet
  }

  const backupDir = path.join(dbDir, '.backups');
  await fs.mkdir(backupDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `${backupPrefix}.${stamp}.bak`);
  await fs.copyFile(filePath, backupPath);

  const allFiles = await fs.readdir(backupDir);
  const matching = allFiles
    .filter((f) => f.startsWith(`${backupPrefix}.`) && f.endsWith('.bak'))
    .sort();

  while (matching.length > MAX_BACKUPS_PER_FILE) {
    const oldest = matching.shift();
    if (oldest) {
      await fs.unlink(path.join(backupDir, oldest)).catch(() => {});
    }
  }
}

export async function readMeta(dbDir: string): Promise<MetaFile> {
  const raw = await fs.readFile(path.join(dbDir, 'meta.json'), 'utf8');
  return JSON.parse(raw) as MetaFile;
}

export async function writeMeta(dbDir: string, meta: MetaFile): Promise<void> {
  const target = path.join(dbDir, 'meta.json');
  await rotateBackup(dbDir, target, 'meta.json');
  const tmp = `${target}.tmp`;
  const serialized = JSON.stringify(meta, null, 2);
  await fs.writeFile(tmp, serialized, 'utf8');
  // Verify valid JSON before rename
  JSON.parse(await fs.readFile(tmp, 'utf8'));
  await fs.rename(tmp, target);
}

export function getCollectionPath(dbDir: string, name: CollectionName): string {
  return path.join(dbDir, 'collections', `${name}.enc`);
}

export async function readCollection<T>(
  dbDir: string,
  name: CollectionName,
  dek: Buffer
): Promise<T[]> {
  const filePath = getCollectionPath(dbDir, name);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const envelope = JSON.parse(raw) as EncryptedEnvelope;
    return decryptJson<T[]>(envelope, dek);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

export async function writeCollection<T>(
  dbDir: string,
  name: CollectionName,
  records: T[],
  dek: Buffer
): Promise<void> {
  const filePath = getCollectionPath(dbDir, name);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await rotateBackup(dbDir, filePath, `${name}.enc`);

  const envelope = encryptJson(records, dek);
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(envelope), 'utf8');

  // Verify GCM authTag by reading back & decrypting before atomic rename
  const verifyRaw = await fs.readFile(tmpPath, 'utf8');
  const verifyEnv = JSON.parse(verifyRaw) as EncryptedEnvelope;
  decryptJson<T[]>(verifyEnv, dek);

  await fs.rename(tmpPath, filePath);
}

export async function writeVaultBlob(
  dbDir: string,
  uuid: string,
  plaintext: Buffer,
  dek: Buffer
): Promise<void> {
  const blobPath = path.join(dbDir, 'vault_blobs', `${uuid}.bin`);
  await fs.mkdir(path.dirname(blobPath), { recursive: true });
  const { iv, authTag, ciphertext } = encryptBuffer(plaintext, dek);
  // Binary layout: [12 bytes IV][16 bytes authTag][ciphertext...]
  const combined = Buffer.concat([iv, authTag, ciphertext]);
  const tmpPath = `${blobPath}.tmp`;
  await fs.writeFile(tmpPath, combined);

  // Verify before rename
  const written = await fs.readFile(tmpPath);
  const vIv = written.subarray(0, 12);
  const vTag = written.subarray(12, 28);
  const vCipher = written.subarray(28);
  const check = decryptBuffer(vIv, vTag, vCipher, dek);
  check.fill(0);

  await fs.rename(tmpPath, blobPath);
}

export async function readVaultBlob(
  dbDir: string,
  uuid: string,
  dek: Buffer
): Promise<Buffer> {
  const blobPath = path.join(dbDir, 'vault_blobs', `${uuid}.bin`);
  const combined = await fs.readFile(blobPath);
  const iv = combined.subarray(0, 12);
  const authTag = combined.subarray(12, 28);
  const ciphertext = combined.subarray(28);
  return decryptBuffer(iv, authTag, ciphertext, dek);
}

export async function deleteVaultBlob(dbDir: string, uuid: string): Promise<void> {
  const blobPath = path.join(dbDir, 'vault_blobs', `${uuid}.bin`);
  await fs.unlink(blobPath).catch(() => {});
}

export async function listBackups(dbDir: string): Promise<{ name: string; sizeBytes: number; mtime: string }[]> {
  const backupDir = path.join(dbDir, '.backups');
  try {
    const files = await fs.readdir(backupDir);
    const items = await Promise.all(
      files.map(async (name) => {
        const stat = await fs.stat(path.join(backupDir, name));
        return {
          name,
          sizeBytes: stat.size,
          mtime: stat.mtime.toISOString(),
        };
      })
    );
    return items.sort((a, b) => b.mtime.localeCompare(a.mtime));
  } catch {
    return [];
  }
}
