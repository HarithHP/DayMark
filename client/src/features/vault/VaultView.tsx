import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  EyeOff,
  FileLock2,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
  Pencil,
} from 'lucide-react';
import { api } from '../../services/api';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import { useClipboardClear } from '../../hooks/useClipboardClear';
import type { VaultCredential } from '../../types';
import { Badge, Button, GlassCard, Input, Modal, TextArea } from '../../components/ui/Primitives';

function generateCryptoPassword(length = 20): string {
  const charset =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{}';
  const bytes = new Uint32Array(length);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => charset[b % charset.length]).join('');
}

function getStrength(pwd: string): { label: string; color: string; pct: number } {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 14) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 2) return { label: 'Weak', color: '#EF4444', pct: 33 };
  if (score <= 4) return { label: 'Strong', color: '#F59E0B', pct: 68 };
  return { label: 'Fortress', color: '#10B981', pct: 100 };
}

export function VaultView() {
  const vaultCredentials = useDayMarkStore((s) => s.vaultCredentials);
  const saveVaultCredentials = useDayMarkStore((s) => s.saveVaultCredentials);
  const vaultFilesIndex = useDayMarkStore((s) => s.vaultFilesIndex);
  const setVaultFilesIndex = useDayMarkStore((s) => s.setVaultFilesIndex);
  const projects = useDayMarkStore((s) => s.projects);
  const addToast = useDayMarkStore((s) => s.addToast);
  const { copySecret, secondsLeft } = useClipboardClear(30);

  const [subTab, setSubTab] = useState<'project' | 'personal' | 'files'>('project');
  const [search, setSearch] = useState('');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  // Credential Modal
  const [credModalOpen, setCredModalOpen] = useState(false);
  const [editingCred, setEditingCred] = useState<VaultCredential | null>(null);
  const [cCategory, setCCategory] = useState<'project' | 'personal'>('project');
  const [cProjectId, setCProjectId] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cUser, setCUser] = useState('');
  const [cPass, setCPass] = useState('');
  const [cNotes, setCNotes] = useState('');

  // File Upload State
  const [fileCategory, setFileCategory] = useState<'project' | 'personal'>('project');
  const [fileProjectId, setFileProjectId] = useState('');
  const [fileTags, setFileTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const filteredCreds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vaultCredentials.filter((c) => {
      if (c.category !== subTab) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.urlOrHost.toLowerCase().includes(q)
      );
    });
  }, [vaultCredentials, subTab, search]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vaultFilesIndex.filter((f) => {
      if (!q) return true;
      return (
        f.originalName.toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [vaultFilesIndex, search]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCredModal = (cred?: VaultCredential) => {
    setEditingCred(cred ?? null);
    setCCategory(cred?.category ?? (subTab === 'personal' ? 'personal' : 'project'));
    setCProjectId(cred?.projectId ?? projects[0]?.id ?? '');
    setCTitle(cred?.title ?? '');
    setCUrl(cred?.urlOrHost ?? '');
    setCUser(cred?.username ?? '');
    setCPass(cred?.password ?? generateCryptoPassword(20));
    setCNotes(cred?.notes ?? '');
    setCredModalOpen(true);
  };

  const handleSaveCred = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    if (editingCred) {
      await saveVaultCredentials(
        vaultCredentials.map((c) =>
          c.id === editingCred.id
            ? {
                ...c,
                category: cCategory,
                projectId: cCategory === 'project' ? cProjectId || undefined : undefined,
                title: cTitle.trim(),
                urlOrHost: cUrl.trim(),
                username: cUser.trim(),
                password: cPass,
                notes: cNotes.trim() || undefined,
                updatedAt: now,
              }
            : c
        )
      );
    } else {
      await saveVaultCredentials([
        {
          id: crypto.randomUUID(),
          category: cCategory,
          projectId: cCategory === 'project' ? cProjectId || undefined : undefined,
          title: cTitle.trim(),
          urlOrHost: cUrl.trim(),
          username: cUser.trim(),
          password: cPass,
          notes: cNotes.trim() || undefined,
          createdAt: now,
          updatedAt: now,
        },
        ...vaultCredentials,
      ]);
    }
    setCredModalOpen(false);
  };

  const handleDeleteCred = async (id: string) => {
    await saveVaultCredentials(vaultCredentials.filter((c) => c.id !== id));
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      let currentList = [...vaultFilesIndex];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('category', fileCategory);
        if (fileCategory === 'project' && fileProjectId) {
          fd.append('projectId', fileProjectId);
        }
        if (fileTags.trim()) {
          fd.append('tags', fileTags.trim());
        }
        const res = await api.uploadVaultFile(fd);
        currentList = [res.file, ...currentList];
      }
      setVaultFilesIndex(currentList);
      setFileTags('');
      addToast({
        title: 'Encrypted & Stored',
        description: `${files.length} file(s) encrypted into vault_blobs/.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Upload Failed', description: (err as Error).message, variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (id: string) => {
    await api.deleteVaultFile(id);
    setVaultFilesIndex(vaultFilesIndex.filter((f) => f.id !== id));
    addToast({ title: 'Encrypted file deleted', variant: 'info' });
  };

  const strength = getStrength(cPass);

  return (
    <div className="space-y-5 overflow-y-auto pr-1">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--dm-border)]">
        <div>
          <h1 className="text-2xl font-bold">Encrypted Vault &amp; File Safe</h1>
          <p className="text-xs text-[var(--dm-ink-muted)]">
            AES-256-GCM credentials and encrypted binary attachments with 30s clipboard auto-clear.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {secondsLeft > 0 && (
            <Badge color="#F59E0B">Clipboard clears in {secondsLeft}s</Badge>
          )}
          {subTab !== 'files' && (
            <Button variant="gold" size="sm" onClick={() => openCredModal()}>
              <Plus className="w-4 h-4" /> Add Credential
            </Button>
          )}
        </div>
      </div>

      {/* Sub-tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 bg-[var(--dm-paper-alt)] p-1 rounded-lg border border-[var(--dm-border)]">
          {[
            { id: 'project' as const, label: 'Project Credentials', icon: KeyRound },
            { id: 'personal' as const, label: 'Personal Vault', icon: Lock },
            { id: 'files' as const, label: 'Encrypted File Safe', icon: FileLock2 },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                  active
                    ? 'bg-[#082340] text-white dark:bg-[#143663] dark:text-white shadow-sm'
                    : 'text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-64">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter vault..."
          />
        </div>
      </div>

      {/* Credentials List */}
      {subTab !== 'files' ? (
        <div className="space-y-3">
          {filteredCreds.length === 0 ? (
            <GlassCard className="text-center py-10">
              <KeyRound className="w-8 h-8 text-[#C9A46A] mx-auto mb-2" />
              <p className="font-serif-book text-xl font-semibold">No Credentials Stored</p>
              <p className="text-xs text-[var(--dm-ink-muted)]">
                Add {subTab === 'project' ? 'project-linked' : 'personal'} passwords, API keys, or
                hosting logins.
              </p>
            </GlassCard>
          ) : (
            filteredCreds.map((c) => {
              const revealed = revealedIds.has(c.id);
              const proj = projects.find((p) => p.id === c.projectId);
              return (
                <GlassCard key={c.id} className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-sm">{c.title}</h3>
                        {proj && <Badge color="#6366F1">{proj.name}</Badge>}
                      </div>
                      <p className="text-xs text-[var(--dm-ink-muted)] font-mono-code">
                        {c.urlOrHost || '—'} • {c.username}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void copySecret(c.password, c.title)}
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </Button>
                      <button
                        onClick={() => toggleReveal(c.id)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[var(--dm-ink-muted)] cursor-pointer"
                        title={revealed ? 'Hide' : 'Reveal'}
                      >
                        {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => openCredModal(c)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[var(--dm-ink-muted)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => void handleDeleteCred(c.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--dm-ink-muted)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="rounded-md bg-[var(--dm-paper)] border border-[var(--dm-border)] px-3 py-2 font-mono-code text-xs flex items-center justify-between">
                    <span>{revealed ? c.password : '••••••••••••••••••••'}</span>
                  </div>
                  {c.notes && (
                    <p className="text-xs text-[var(--dm-ink-muted)] italic">{c.notes}</p>
                  )}
                </GlassCard>
              );
            })
          )}
        </div>
      ) : (
        /* Encrypted File Safe */
        <div className="space-y-4">
          <GlassCard className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={fileCategory}
                onChange={(e) => setFileCategory(e.target.value as 'project' | 'personal')}
                className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-xs"
              >
                <option value="project">Attach to Project</option>
                <option value="personal">Personal Safe</option>
              </select>
              {fileCategory === 'project' && (
                <select
                  value={fileProjectId}
                  onChange={(e) => setFileProjectId(e.target.value)}
                  className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-xs"
                >
                  <option value="">Select Project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
              <Input
                value={fileTags}
                onChange={(e) => setFileTags(e.target.value)}
                placeholder="Tags (comma-separated, e.g. ftp, env)"
              />
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                void handleUploadFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-[#C9A46A] bg-[#C9A46A]/10'
                  : 'border-[var(--dm-border)] hover:border-[#C9A46A]/60'
              }`}
            >
              <UploadCloud className="w-8 h-8 text-[#C9A46A] mb-2" />
              <p className="text-sm font-medium">
                {uploading
                  ? 'Encrypting & writing to vault_blobs/...'
                  : 'Drop .env, FTP configs, PDFs, or keys here — or click to browse'}
              </p>
              <p className="text-xs text-[var(--dm-ink-muted)] mt-1">
                Files are encrypted with AES-256-GCM before hitting disk (max 50 MB).
              </p>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={(e) => void handleUploadFiles(e.target.files)}
              />
            </label>
          </GlassCard>

          <div className="space-y-2">
            {filteredFiles.map((f) => {
              const proj = projects.find((p) => p.id === f.projectId);
              return (
                <GlassCard
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm truncate">{f.originalName}</span>
                      {proj && <Badge color="#6366F1">{proj.name}</Badge>}
                      {f.tags.map((t) => (
                        <Badge key={t} color="#C9A46A">
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--dm-ink-muted)]">
                      {(f.sizeBytes / 1024).toFixed(1)} KB • Encrypted blob {f.id.slice(0, 8)}…
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={api.getVaultFileDownloadUrl(f.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] text-xs font-medium hover:border-[#C9A46A]"
                    >
                      <Download className="w-3.5 h-3.5" /> Decrypt &amp; Download
                    </a>
                    <button
                      onClick={() => void handleDeleteFile(f.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--dm-ink-muted)] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {/* Credential Modal */}
      <Modal
        open={credModalOpen}
        onClose={() => setCredModalOpen(false)}
        title={editingCred ? 'Edit Credential' : 'New Encrypted Credential'}
      >
        <form onSubmit={handleSaveCred} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Category
              </label>
              <select
                value={cCategory}
                onChange={(e) => setCCategory(e.target.value as 'project' | 'personal')}
                className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-sm"
              >
                <option value="project">Project Credential</option>
                <option value="personal">Personal Vault</option>
              </select>
            </div>
            {cCategory === 'project' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
                  Linked Project
                </label>
                <select
                  value={cProjectId}
                  onChange={(e) => setCProjectId(e.target.value)}
                  className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-sm"
                >
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <Input
            label="Title"
            required
            value={cTitle}
            onChange={(e) => setCTitle(e.target.value)}
            placeholder="e.g., Production Postgres, Personal Gmail"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="URL / Host"
              value={cUrl}
              onChange={(e) => setCUrl(e.target.value)}
              placeholder="https://..."
            />
            <Input
              label="Username / Email"
              required
              value={cUser}
              onChange={(e) => setCUser(e.target.value)}
              placeholder="admin"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex gap-2 items-end">
              <Input
                label="Password / Secret"
                required
                value={cPass}
                onChange={(e) => setCPass(e.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCPass(generateCryptoPassword(20))}
                title="Generate cryptographic password"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{ width: `${strength.pct}%`, backgroundColor: strength.color }}
                />
              </div>
              <span className="text-[10px] font-semibold" style={{ color: strength.color }}>
                {strength.label}
              </span>
            </div>
          </div>

          <TextArea
            label="Encrypted Notes (Optional)"
            rows={2}
            value={cNotes}
            onChange={(e) => setCNotes(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCredModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Save to Vault
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
