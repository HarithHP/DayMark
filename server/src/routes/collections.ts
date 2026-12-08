import { Router, type NextFunction, type Request, type Response } from 'express';
import { readAppConfig } from '../config/appConfig.js';
import { sessionManager } from '../session/sessionManager.js';
import { readCollection, writeCollection } from '../storage/atomicStore.js';
import type {
  CollectionName,
  DiaryEntry,
  Project,
  ProjectType,
  Reminder,
  UserProfile,
  VaultCredential,
  VaultFileIndexItem,
} from '../types/index.js';

export const collectionsRouter = Router();

const ALLOWED_COLLECTIONS: CollectionName[] = [
  'project_types',
  'projects',
  'diary_entries',
  'vault_credentials',
  'vault_files_index',
  'reminders',
];

export interface UnlockedContext {
  dbDir: string;
  dek: Buffer;
}

export function getUnlockedContext(req: Request): UnlockedContext {
  const ctx = (req as unknown as { unlockedCtx?: UnlockedContext }).unlockedCtx;
  if (!ctx) throw new Error('VAULT_LOCKED');
  return ctx;
}

export async function requireUnlocked(req: Request, res: Response, next: NextFunction) {
  try {
    const config = await readAppConfig();
    if (!config.databaseDir) {
      res.status(400).json({ error: 'DATABASE_NOT_CONFIGURED' });
      return;
    }
    const dek = sessionManager.getDEK();
    (req as unknown as { unlockedCtx: UnlockedContext }).unlockedCtx = {
      dbDir: config.databaseDir,
      dek,
    };
    next();
  } catch {
    res.status(401).json({ error: 'VAULT_LOCKED' });
  }
}

collectionsRouter.use(requireUnlocked);

collectionsRouter.get('/bundle/all', async (req, res) => {
  try {
    const { dbDir, dek } = getUnlockedContext(req);
    const [
      users,
      projectTypes,
      projects,
      diaryEntries,
      vaultCredentials,
      vaultFilesIndex,
      reminders,
    ] = await Promise.all([
      readCollection<UserProfile>(dbDir, 'users', dek),
      readCollection<ProjectType>(dbDir, 'project_types', dek),
      readCollection<Project>(dbDir, 'projects', dek),
      readCollection<DiaryEntry>(dbDir, 'diary_entries', dek),
      readCollection<VaultCredential>(dbDir, 'vault_credentials', dek),
      readCollection<VaultFileIndexItem>(dbDir, 'vault_files_index', dek),
      readCollection<Reminder>(dbDir, 'reminders', dek),
    ]);

    const rawProfile = users[0];
    const profile = rawProfile
      ? {
          id: rawProfile.id,
          email: rawProfile.email,
          username: rawProfile.username,
          fullName: rawProfile.fullName,
          dob: rawProfile.dob,
          avatarBase64: rawProfile.avatarBase64,
          autoLockMinutes: rawProfile.autoLockMinutes ?? 10,
          createdAt: rawProfile.createdAt,
          updatedAt: rawProfile.updatedAt,
        }
      : null;

    res.json({
      profile,
      projectTypes,
      projects,
      diaryEntries,
      vaultCredentials,
      vaultFilesIndex,
      reminders,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

collectionsRouter.get('/:name', async (req, res) => {
  const name = req.params.name as CollectionName;
  if (!ALLOWED_COLLECTIONS.includes(name)) {
    res.status(400).json({ error: `Unsupported collection: ${name}` });
    return;
  }
  try {
    const { dbDir, dek } = getUnlockedContext(req);
    const records = await readCollection(dbDir, name, dek);
    res.json({ records });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

collectionsRouter.put('/:name', async (req, res) => {
  const name = req.params.name as CollectionName;
  if (!ALLOWED_COLLECTIONS.includes(name)) {
    res.status(400).json({ error: `Unsupported collection: ${name}` });
    return;
  }
  try {
    const { records } = req.body as { records?: unknown[] };
    if (!Array.isArray(records)) {
      res.status(400).json({ error: 'records must be an array.' });
      return;
    }
    const { dbDir, dek } = getUnlockedContext(req);
    await writeCollection(dbDir, name, records, dek);
    res.json({ ok: true, count: records.length });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
