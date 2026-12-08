import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

export interface AppConfig {
  databaseDir: string | null;
  updatedAt: string;
}

function getConfigDir(): string {
  return process.env.DAYMARK_CONFIG_DIR || path.join(os.homedir(), '.daymark');
}

function getConfigPath(): string {
  return path.join(getConfigDir(), 'config.json');
}

export async function readAppConfig(): Promise<AppConfig> {
  try {
    const raw = await fs.readFile(getConfigPath(), 'utf8');
    const parsed = JSON.parse(raw) as AppConfig;
    return {
      databaseDir: parsed.databaseDir || null,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return { databaseDir: null, updatedAt: new Date().toISOString() };
  }
}

export async function saveAppConfig(databaseDir: string | null): Promise<AppConfig> {
  const dir = getConfigDir();
  await fs.mkdir(dir, { recursive: true });
  const config: AppConfig = {
    databaseDir: databaseDir ? path.resolve(databaseDir) : null,
    updatedAt: new Date().toISOString(),
  };
  const tmpPath = `${getConfigPath()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(config, null, 2), 'utf8');
  await fs.rename(tmpPath, getConfigPath());
  return config;
}

export async function ensureDatabaseStructure(dbDir: string): Promise<string> {
  const resolved = path.resolve(dbDir);
  await fs.mkdir(resolved, { recursive: true });
  await fs.mkdir(path.join(resolved, 'collections'), { recursive: true });
  await fs.mkdir(path.join(resolved, 'vault_blobs'), { recursive: true });
  await fs.mkdir(path.join(resolved, '.backups'), { recursive: true });
  return resolved;
}

export async function hasDatabaseMeta(dbDir: string): Promise<boolean> {
  try {
    await fs.access(path.join(path.resolve(dbDir), 'meta.json'));
    return true;
  } catch {
    return false;
  }
}

export interface DirEntryInfo {
  name: string;
  path: string;
  isDayMarkDb: boolean;
}

export async function listSubdirectories(targetPath?: string): Promise<{
  currentPath: string;
  parentPath: string | null;
  directories: DirEntryInfo[];
  isDayMarkDb: boolean;
}> {
  const resolved = targetPath ? path.resolve(targetPath) : os.homedir();
  const entries = await fs.readdir(resolved, { withFileTypes: true });
  const directories: DirEntryInfo[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.') || entry.name === '$RECYCLE.BIN' || entry.name === 'System Volume Information') {
      continue;
    }
    const fullPath = path.join(resolved, entry.name);
    const isDb = await hasDatabaseMeta(fullPath);
    directories.push({ name: entry.name, path: fullPath, isDayMarkDb: isDb });
  }

  directories.sort((a, b) => a.name.localeCompare(b.name));
  const parent = path.dirname(resolved);
  return {
    currentPath: resolved,
    parentPath: parent !== resolved ? parent : null,
    directories,
    isDayMarkDb: await hasDatabaseMeta(resolved),
  };
}
