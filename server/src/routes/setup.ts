import { Router } from 'express';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import {
  ensureDatabaseStructure,
  hasDatabaseMeta,
  listSubdirectories,
  readAppConfig,
  saveAppConfig,
} from '../config/appConfig.js';
import { sessionManager } from '../session/sessionManager.js';

const execFileAsync = promisify(execFile);
export const setupRouter = Router();

setupRouter.get('/status', async (_req, res) => {
  try {
    const config = await readAppConfig();
    let hasAccount = false;
    if (config.databaseDir) {
      hasAccount = await hasDatabaseMeta(config.databaseDir);
    }
    const unlocked = sessionManager.isUnlocked();
    res.json({
      configured: Boolean(config.databaseDir),
      databaseDir: config.databaseDir,
      hasAccount,
      unlocked,
      remainingLockSeconds: sessionManager.getRemainingLockSeconds(),
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

setupRouter.get('/browse', async (req, res) => {
  try {
    const target = typeof req.query.path === 'string' ? req.query.path : undefined;
    const result = await listSubdirectories(target);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

setupRouter.post('/native-pick', async (_req, res) => {
  if (process.platform !== 'win32') {
    res.status(400).json({ error: 'Native picker is only available on Windows hosts.' });
    return;
  }
  try {
    const psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
      $dialog.Description = "Select or create your DayMark_Database folder"
      $dialog.ShowNewFolderButton = $true
      $top = New-Object System.Windows.Forms.Form
      $top.TopMost = $true
      if ($dialog.ShowDialog($top) -eq [System.Windows.Forms.DialogResult]::OK) {
        Write-Output $dialog.SelectedPath
      }
    `;
    const { stdout } = await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-STA',
      '-Command',
      psScript,
    ]);
    const selected = stdout.trim();
    if (!selected) {
      res.json({ cancelled: true, path: null });
      return;
    }
    res.json({ cancelled: false, path: selected });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

setupRouter.post('/select-folder', async (req, res) => {
  try {
    const { folderPath, appendSubfolder } = req.body as {
      folderPath?: string;
      appendSubfolder?: boolean;
    };
    if (!folderPath || !folderPath.trim()) {
      res.status(400).json({ error: 'Folder path is required.' });
      return;
    }

    let targetDir = path.resolve(folderPath.trim());
    const alreadyDb = await hasDatabaseMeta(targetDir);
    if (!alreadyDb && appendSubfolder && path.basename(targetDir) !== 'DayMark_Database') {
      targetDir = path.join(targetDir, 'DayMark_Database');
    }

    await ensureDatabaseStructure(targetDir);
    await saveAppConfig(targetDir);
    sessionManager.lock();

    const hasAccount = await hasDatabaseMeta(targetDir);
    res.json({
      configured: true,
      databaseDir: targetDir,
      hasAccount,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

setupRouter.post('/disconnect', async (_req, res) => {
  try {
    sessionManager.lock();
    await saveAppConfig(null);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
