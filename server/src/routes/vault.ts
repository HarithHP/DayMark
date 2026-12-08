import { Router, type Request } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import {
  deleteVaultBlob,
  readCollection,
  readVaultBlob,
  writeCollection,
  writeVaultBlob,
} from '../storage/atomicStore.js';
import type { VaultFileIndexItem } from '../types/index.js';
import { getUnlockedContext, requireUnlocked } from './collections.js';

export const vaultRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max per encrypted vault file
});

vaultRouter.use(requireUnlocked);

vaultRouter.post('/files', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded.' });
      return;
    }
    const { dbDir, dek } = getUnlockedContext(req);
    const { category, projectId, tags, notes } = req.body as {
      category?: 'project' | 'personal';
      projectId?: string;
      tags?: string;
      notes?: string;
    };

    const id = uuidv4();
    await writeVaultBlob(dbDir, id, file.buffer, dek);
    file.buffer.fill(0);

    const existing = await readCollection<VaultFileIndexItem>(dbDir, 'vault_files_index', dek);
    const item: VaultFileIndexItem = {
      id,
      category: category === 'project' ? 'project' : 'personal',
      projectId: category === 'project' && projectId ? projectId : undefined,
      originalName: file.originalname,
      mimeType: file.mimetype || 'application/octet-stream',
      sizeBytes: file.size,
      tags: tags
        ? tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      notes: notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const updated = [item, ...existing];
    await writeCollection(dbDir, 'vault_files_index', updated, dek);
    res.status(201).json({ file: item });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

vaultRouter.get('/files/:id/download', async (req, res) => {
  try {
    const { dbDir, dek } = getUnlockedContext(req);
    const id = String(req.params.id);
    const index = await readCollection<VaultFileIndexItem>(dbDir, 'vault_files_index', dek);
    const meta = index.find((f) => f.id === id);
    if (!meta) {
      res.status(404).json({ error: 'Encrypted file not found.' });
      return;
    }

    const plaintext = await readVaultBlob(dbDir, id, dek);
    res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(meta.originalName)}"`
    );
    res.send(plaintext);
    plaintext.fill(0);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

vaultRouter.delete('/files/:id', async (req, res) => {
  try {
    const { dbDir, dek } = getUnlockedContext(req);
    const id = String(req.params.id);
    const index = await readCollection<VaultFileIndexItem>(dbDir, 'vault_files_index', dek);
    const next = index.filter((f) => f.id !== id);
    await writeCollection(dbDir, 'vault_files_index', next, dek);
    await deleteVaultBlob(dbDir, id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
