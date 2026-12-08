import React, { useEffect, useState } from 'react';
import { Camera, FolderSync, HardDrive, Lock, Save, ShieldCheck, Key } from 'lucide-react';
import { api } from '../../services/api';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import type { BackupInfo } from '../../types';
import { Badge, Button, GlassCard, Input } from '../../components/ui/Primitives';

async function fileToWebPDataUrl(file: File, maxSize = 256): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(maxSize / bitmap.width, maxSize / bitmap.height, 1);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return canvas.toDataURL('image/webp', 0.85);
}

export function ProfileView() {
  const profile = useDayMarkStore((s) => s.profile);
  const setProfile = useDayMarkStore((s) => s.setProfile);
  const setVaultFilesIndex = useDayMarkStore((s) => s.setVaultFilesIndex);
  const setupStatus = useDayMarkStore((s) => s.setupStatus);
  const refreshSetupStatus = useDayMarkStore((s) => s.refreshSetupStatus);
  const addToast = useDayMarkStore((s) => s.addToast);

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [dob, setDob] = useState(profile?.dob ?? '');
  const [autoLockMinutes, setAutoLockMinutes] = useState(profile?.autoLockMinutes ?? 10);
  const [avatarBase64, setAvatarBase64] = useState<string | undefined>(profile?.avatarBase64);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [backups, setBackups] = useState<BackupInfo[]>([]);

  useEffect(() => {
    api.listBackups().then((res) => setBackups(res.backups)).catch(() => {});
  }, []);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webp = await fileToWebPDataUrl(file);
      setAvatarBase64(webp);
    } catch {
      addToast({ title: 'Could not process image', variant: 'error' });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        fullName,
        username,
        dob,
        autoLockMinutes,
        avatarBase64,
      });
      setProfile(res.profile);
      if (res.vaultFilesIndex) {
        setVaultFilesIndex(res.vaultFilesIndex);
      }
      addToast({
        title: 'Profile Encrypted & Saved',
        description: res.vaultFilesIndex
          ? 'Profile updated and new photo saved inside Encrypted File Vault.'
          : 'Changes written to users.enc.',
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Save Failed', description: (err as Error).message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      addToast({
        title: 'Master Password Updated',
        description: 'Your DEK was re-wrapped cleanly.',
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Error', description: (err as Error).message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6 overflow-y-auto pr-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Profile &amp; Security</h1>
          <p className="text-xs text-[var(--dm-ink-muted)]">
            Manage your encrypted identity, password, and portable database backups.
          </p>
        </div>
        <Badge color="#10B981">
          <Lock className="w-3 h-3" /> Gmail Locked: {profile?.email}
        </Badge>
      </div>

      <form onSubmit={handleSaveProfile}>
        <GlassCard className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              {avatarBase64 ? (
                <img
                  src={avatarBase64}
                  alt="Avatar"
                  className="w-20 h-20 rounded-lg object-cover border-2 border-[#C9A46A]"
                />
              ) : (
                <div className="w-20 h-20 rounded-lg bg-[#082340] dark:bg-[#143663] text-[#C9A46A] flex items-center justify-center text-3xl font-bold">
                  {fullName?.charAt(0).toUpperCase() || 'D'}
                </div>
              )}
              <label className="absolute -bottom-2 -right-2 p-1.5 rounded-lg bg-[#C9A46A] text-[#082340] cursor-pointer shadow-md hover:scale-105 transition-transform">
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleAvatarChange(e)}
                />
              </label>
            </div>
            <div className="text-xs text-[var(--dm-ink-muted)] space-y-1">
              <p className="font-medium text-[var(--dm-ink)]">Encrypted Profile Photo (WebP)</p>
              <p>
                Stored encrypted in <code className="font-mono-code">users.enc</code> and also
                archived inside your <strong>Encrypted File Safe</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <Input
              label="Date of Birth"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
            <Input
              label="Auto-Lock Inactivity (Minutes)"
              type="number"
              min={1}
              max={120}
              value={autoLockMinutes}
              onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="gold" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </GlassCard>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form onSubmit={handleChangePassword}>
          <GlassCard className="space-y-3 h-full">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Key className="w-4 h-4 text-[#C9A46A]" /> Change Master Password
            </h3>
            <Input
              label="Current Password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New Password (min 8 chars)"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Button type="submit" variant="primary" size="sm">
              Re-wrap Encryption Key
            </Button>
          </GlassCard>
        </form>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#C9A46A]" /> Portable Database
            </h3>
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await api.disconnectFolder();
                await refreshSetupStatus();
              }}
            >
              <FolderSync className="w-3.5 h-3.5" /> Switch Folder
            </Button>
          </div>
          <p className="text-xs font-mono-code text-[var(--dm-ink-muted)] break-all">
            {setupStatus?.databaseDir}
          </p>
          <div className="pt-2 border-t border-[var(--dm-border)]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)] mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Rolling Encrypted Backups ({backups.length})
            </p>
            <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] font-mono-code text-[var(--dm-ink-muted)]">
              {backups.slice(0, 6).map((b) => (
                <div key={b.name} className="truncate">
                  {b.name} ({Math.round(b.sizeBytes / 1024)} KB)
                </div>
              ))}
              {backups.length === 0 && <p className="italic">No backups yet.</p>}
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
