import { Router, type Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { scrubBuffer, unwrapDEK, wrapDEK } from '../crypto/engine.js';
import { sessionManager } from '../session/sessionManager.js';
import {
  listBackups,
  readCollection,
  readMeta,
  writeCollection,
  writeMeta,
  writeVaultBlob,
} from '../storage/atomicStore.js';
import type { UserProfile, VaultFileIndexItem } from '../types/index.js';
import { getUnlockedContext, requireUnlocked } from './collections.js';

export const profileRouter = Router();

profileRouter.use(requireUnlocked);

profileRouter.get('/', async (req, res) => {
  try {
    const { dbDir, dek } = getUnlockedContext(req);
    const users = await readCollection<UserProfile>(dbDir, 'users', dek);
    const profile = users[0];
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

profileRouter.put('/', async (req, res) => {
  try {
    const { dbDir, dek } = getUnlockedContext(req);
    const users = await readCollection<UserProfile>(dbDir, 'users', dek);
    const current = users[0];
    if (!current) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const {
      username,
      fullName,
      dob,
      avatarBase64,
      autoLockMinutes,
    } = req.body as {
      username?: string;
      fullName?: string;
      dob?: string;
      avatarBase64?: string | null;
      autoLockMinutes?: number;
    };

    const nextAvatar =
      avatarBase64 === null ? undefined : avatarBase64 ?? current.avatarBase64;
    const avatarChanged =
      typeof avatarBase64 === 'string' &&
      avatarBase64.startsWith('data:image/') &&
      avatarBase64 !== current.avatarBase64;

    const updated: UserProfile = {
      ...current,
      // Email is permanently locked
      username: username?.trim() || current.username,
      fullName: fullName?.trim() || current.fullName,
      dob: dob?.trim() || current.dob,
      avatarBase64: nextAvatar,
      autoLockMinutes:
        typeof autoLockMinutes === 'number'
          ? Math.max(1, Math.min(120, autoLockMinutes))
          : current.autoLockMinutes ?? 10,
      updatedAt: new Date().toISOString(),
    };

    await writeCollection(dbDir, 'users', [updated], dek);

    // Also save updated profile photo inside Encrypted File Vault
    let updatedVaultFiles: VaultFileIndexItem[] | undefined;
    if (avatarChanged && avatarBase64) {
      const match = avatarBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1];
        const ext = mimeType.split('/')[1] || 'webp';
        const rawBytes = Buffer.from(match[2], 'base64');
        const blobId = uuidv4();
        await writeVaultBlob(dbDir, blobId, rawBytes, dek);

        const existingFiles = await readCollection<VaultFileIndexItem>(
          dbDir,
          'vault_files_index',
          dek
        );
        const vaultItem: VaultFileIndexItem = {
          id: blobId,
          category: 'personal',
          originalName: `Profile-Photo-${new Date().toISOString().slice(0, 10)}.${ext}`,
          mimeType,
          sizeBytes: rawBytes.length,
          tags: ['profile', 'avatar'],
          notes: 'Encrypted profile photo',
          createdAt: new Date().toISOString(),
        };
        rawBytes.fill(0);
        updatedVaultFiles = [vaultItem, ...existingFiles];
        await writeCollection(dbDir, 'vault_files_index', updatedVaultFiles, dek);
      }
    }

    sessionManager.setAutoLockMinutes(updated.autoLockMinutes ?? 10);
    res.json({ profile: updated, vaultFilesIndex: updatedVaultFiles });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

profileRouter.post('/change-password', async (req, res) => {
  try {
    const { dbDir } = getUnlockedContext(req);
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      res.status(400).json({
        error: 'Current password and a new password (min 8 chars) are required.',
      });
      return;
    }

    const meta = await readMeta(dbDir);
    let verifiedDek: Buffer;
    try {
      verifiedDek = await unwrapDEK(meta.passwordWrappedDEK, currentPassword);
    } catch {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    try {
      meta.passwordWrappedDEK = await wrapDEK(verifiedDek, newPassword);
      meta.updatedAt = new Date().toISOString();
      await writeMeta(dbDir, meta);
      res.json({ ok: true });
    } finally {
      scrubBuffer(verifiedDek);
    }
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

profileRouter.get('/backups', async (req, res) => {
  try {
    const { dbDir } = getUnlockedContext(req);
    const backups = await listBackups(dbDir);
    res.json({ backups });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
