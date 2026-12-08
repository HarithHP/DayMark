import { useEffect, useState } from 'react';
import { FolderOpen, FolderPlus, ArrowUp, CheckCircle2, HardDrive, Shield } from 'lucide-react';
import { api } from '../../services/api';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import type { BrowseResult } from '../../types';
import { Button, GlassCard, Input } from '../../components/ui/Primitives';
import { ThemeToggleButton } from '../../components/ui/ThemeToggleButton';

export function FolderSetupWizard() {
  const refreshSetupStatus = useDayMarkStore((s) => s.refreshSetupStatus);
  const addToast = useDayMarkStore((s) => s.addToast);

  const [folderPath, setFolderPath] = useState('');
  const [appendSubfolder, setAppendSubfolder] = useState(true);
  const [browse, setBrowse] = useState<BrowseResult | null>(null);
  const [loading, setLoading] = useState(false);

  const loadDir = async (target?: string) => {
    try {
      const res = await api.browseDirectories(target);
      setBrowse(res);
      setFolderPath(res.currentPath);
    } catch {
      // Ignore browse errors
    }
  };

  useEffect(() => {
    void loadDir();
  }, []);

  const handleNativePick = async () => {
    try {
      const res = await api.nativePickFolder();
      if (!res.cancelled && res.path) {
        setFolderPath(res.path);
        await loadDir(res.path);
      }
    } catch (err) {
      addToast({
        title: 'Picker unavailable',
        description: (err as Error).message,
        variant: 'warning',
      });
    }
  };

  const handleConfirm = async () => {
    if (!folderPath.trim()) return;
    setLoading(true);
    try {
      const res = await api.selectFolder(folderPath.trim(), appendSubfolder);
      addToast({
        title: res.hasAccount ? 'Existing Vault Linked' : 'Database Folder Initialized',
        description: res.databaseDir,
        variant: 'success',
      });
      await refreshSetupStatus();
    } catch (err) {
      addToast({
        title: 'Failed to initialize folder',
        description: (err as Error).message,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggleButton />
      </div>
      <div className="w-full max-w-2xl rounded-lg border border-[var(--dm-border)] paper-grain book-shadow p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="bg-white rounded-lg px-5 py-3 border border-[var(--dm-border)] shadow-sm mb-4">
            <img src="/logo-colored.svg" alt="DayMark" className="h-20 w-auto" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--dm-ink)]">
            Select Your Portable Vault Folder
          </h1>
          <p className="text-sm text-[var(--dm-ink-muted)] mt-1 max-w-lg">
            All encrypted collections and vault files are stored in a single self-contained{' '}
            <code className="font-mono-code text-xs px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">
              DayMark_Database
            </code>{' '}
            folder. Copy it to any new laptop and unlock instantly.
          </p>
        </div>

        <GlassCard className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2 items-end">
            <Input
              label="Target Folder Path"
              value={folderPath}
              onChange={(e) => setFolderPath(e.target.value)}
              placeholder="D:\MyData\DayMark_Database"
            />
            <Button variant="secondary" onClick={() => void handleNativePick()} className="shrink-0">
              <FolderOpen className="w-4 h-4" /> Browse OS
            </Button>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--dm-ink-muted)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={appendSubfolder}
              onChange={(e) => setAppendSubfolder(e.target.checked)}
              className="rounded border-[var(--dm-border)] accent-[#C9A46A]"
            />
            <span>
              Create inside <code className="font-mono-code">DayMark_Database/</code> subfolder (unless already a DayMark vault)
            </span>
          </label>

          {/* Directory Browser */}
          {browse && (
            <div className="rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-[var(--dm-paper-alt)] border-b border-[var(--dm-border)] text-xs">
                <div className="flex items-center gap-2 truncate">
                  <HardDrive className="w-3.5 h-3.5 text-[#C9A46A] shrink-0" />
                  <span className="font-mono-code truncate">{browse.currentPath}</span>
                </div>
                {browse.parentPath && (
                  <button
                    onClick={() => void loadDir(browse.parentPath!)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <ArrowUp className="w-3 h-3" /> Up
                  </button>
                )}
              </div>

              {browse.isDayMarkDb && (
                <div className="px-3 py-2 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Existing DayMark vault detected in this folder!</span>
                </div>
              )}

              <div className="max-h-48 overflow-y-auto divide-y divide-[var(--dm-border)]">
                {browse.directories.length === 0 ? (
                  <p className="text-xs text-[var(--dm-ink-muted)] p-3 text-center">
                    No subdirectories here.
                  </p>
                ) : (
                  browse.directories.map((dir) => (
                    <button
                      key={dir.path}
                      onClick={() => void loadDir(dir.path)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FolderOpen className="w-3.5 h-3.5 text-[#C9A46A] shrink-0" />
                        <span className="truncate">{dir.name}</span>
                      </span>
                      {dir.isDayMarkDb && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium">
                          DayMark Vault
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5 text-xs text-[var(--dm-ink-muted)]">
              <Shield className="w-3.5 h-3.5 text-[#C9A46A]" />
              <span>Zero-knowledge AES-256-GCM storage</span>
            </div>
            <Button
              variant="gold"
              onClick={() => void handleConfirm()}
              disabled={loading || !folderPath.trim()}
            >
              <FolderPlus className="w-4 h-4" />
              {loading ? 'Initializing...' : 'Use This Folder'}
            </Button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
