import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  ensureDatabaseStructure,
  hasDatabaseMeta,
  readAppConfig,
} from '../config/appConfig.js';
import {
  generateDEK,
  generateRecoveryKey,
  scrubBuffer,
  unwrapDEK,
  wrapDEK,
} from '../crypto/engine.js';
import { sessionManager } from '../session/sessionManager.js';
import {
  readCollection,
  readMeta,
  writeCollection,
  writeMeta,
} from '../storage/atomicStore.js';
import type { MetaFile, ProjectType, UserProfile } from '../types/index.js';

export const authRouter = Router();

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

authRouter.post('/register', async (req, res) => {
  try {
    const config = await readAppConfig();
    if (!config.databaseDir) {
      res.status(400).json({ error: 'Data folder is not configured.' });
      return;
    }
    if (await hasDatabaseMeta(config.databaseDir)) {
      res.status(409).json({ error: 'A DayMark vault already exists in this folder.' });
      return;
    }

    const { email, username, fullName, dob, password } = req.body as {
      email?: string;
      username?: string;
      fullName?: string;
      dob?: string;
      password?: string;
    };

    if (!email || !GMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'A valid @gmail.com address is required.' });
      return;
    }
    if (!username?.trim() || !fullName?.trim() || !dob?.trim()) {
      res.status(400).json({ error: 'Username, Full Name, and Date of Birth are required.' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const dbDir = await ensureDatabaseStructure(config.databaseDir);
    const normalizedEmail = email.trim().toLowerCase();
    const dek = generateDEK();
    const recoveryKey = generateRecoveryKey();

    try {
      const passwordWrappedDEK = await wrapDEK(dek, password);
      const recoveryWrappedDEK = await wrapDEK(dek, recoveryKey);
      const now = new Date().toISOString();

      const meta: MetaFile = {
        schemaVersion: 1,
        createdAt: now,
        updatedAt: now,
        email: normalizedEmail,
        passwordWrappedDEK,
        recoveryWrappedDEK,
      };
      await writeMeta(dbDir, meta);

      const profile: UserProfile = {
        id: uuidv4(),
        email: normalizedEmail,
        username: username.trim(),
        fullName: fullName.trim(),
        dob: dob.trim(),
        autoLockMinutes: 10,
        createdAt: now,
        updatedAt: now,
      };

      const defaultTypes: ProjectType[] = [
        { id: uuidv4(), name: 'Personal', color: '#143663', createdAt: now },
        { id: uuidv4(), name: 'Office', color: '#082340', createdAt: now },
        { id: uuidv4(), name: 'Family', color: '#C9A46A', createdAt: now },
        { id: uuidv4(), name: 'Side Hustle', color: '#10B981', createdAt: now },
      ];

      await writeCollection(dbDir, 'users', [profile], dek);
      await writeCollection(dbDir, 'project_types', defaultTypes, dek);
      await writeCollection(dbDir, 'projects', [], dek);
      await writeCollection(dbDir, 'diary_entries', [], dek);
      await writeCollection(dbDir, 'vault_credentials', [], dek);
      await writeCollection(dbDir, 'vault_files_index', [], dek);
      await writeCollection(dbDir, 'reminders', [], dek);

      sessionManager.setAutoLockMinutes(profile.autoLockMinutes ?? 10);
      sessionManager.unlock(dek);

      res.status(201).json({
        profile,
        recoveryKey,
      });
    } finally {
      scrubBuffer(dek);
    }
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const config = await readAppConfig();
    if (!config.databaseDir || !(await hasDatabaseMeta(config.databaseDir))) {
      res.status(400).json({ error: 'No DayMark vault found in selected folder.' });
      return;
    }

    const { password } = req.body as { password?: string };
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const meta = await readMeta(config.databaseDir);
    let dek: Buffer;
    try {
      dek = await unwrapDEK(meta.passwordWrappedDEK, password);
    } catch {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    try {
      const users = await readCollection<UserProfile>(config.databaseDir, 'users', dek);
      const profile = users[0];
      if (!profile) {
        res.status(500).json({ error: 'User profile collection is empty.' });
        return;
      }
      sessionManager.setAutoLockMinutes(profile.autoLockMinutes ?? 10);
      sessionManager.unlock(dek);
      res.json({ profile });
    } finally {
      scrubBuffer(dek);
    }
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

authRouter.post('/lock', (_req, res) => {
  sessionManager.lock();
  res.json({ unlocked: false });
});

authRouter.post('/heartbeat', (_req, res) => {
  if (!sessionManager.isUnlocked()) {
    res.status(401).json({ unlocked: false, remainingLockSeconds: 0 });
    return;
  }
  sessionManager.touch();
  res.json({
    unlocked: true,
    remainingLockSeconds: sessionManager.getRemainingLockSeconds(),
  });
});

authRouter.post('/reset-password', async (req, res) => {
  try {
    const config = await readAppConfig();
    if (!config.databaseDir || !(await hasDatabaseMeta(config.databaseDir))) {
      res.status(400).json({ error: 'No DayMark vault found.' });
      return;
    }
    const meta = await readMeta(config.databaseDir);
    const { recoveryKey, newPassword } = req.body as {
      recoveryKey?: string;
      newPassword?: string;
    };

    if (!newPassword || newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    if (!recoveryKey?.trim()) {
      res.status(400).json({ error: 'Recovery Key is required to unwrap your encryption key.' });
      return;
    }

    let dek: Buffer;
    try {
      dek = await unwrapDEK(meta.recoveryWrappedDEK, recoveryKey.trim().toUpperCase());
    } catch {
      res.status(401).json({ error: 'Invalid Recovery Key.' });
      return;
    }

    try {
      const passwordWrappedDEK = await wrapDEK(dek, newPassword);
      meta.passwordWrappedDEK = passwordWrappedDEK;
      meta.updatedAt = new Date().toISOString();
      await writeMeta(config.databaseDir, meta);

      const users = await readCollection<UserProfile>(config.databaseDir, 'users', dek);
      const profile = users[0] ?? null;
      sessionManager.setAutoLockMinutes(profile?.autoLockMinutes ?? 10);
      sessionManager.unlock(dek);

      res.json({ profile });
    } finally {
      scrubBuffer(dek);
    }
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
