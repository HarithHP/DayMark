import React, { useState } from 'react';
import {
  Copy,
  Download,
  FileUp,
  FolderSync,
  KeyRound,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import { Button, GlassCard, Input, Modal } from '../../components/ui/Primitives';
import { ThemeToggleButton } from '../../components/ui/ThemeToggleButton';

export function AuthScreen() {
  const setupStatus = useDayMarkStore((s) => s.setupStatus);
  const refreshSetupStatus = useDayMarkStore((s) => s.refreshSetupStatus);
  const setDeveloperNoteOpen = useDayMarkStore((s) => s.setDeveloperNoteOpen);
  const addToast = useDayMarkStore((s) => s.addToast);

  const hasAccount = setupStatus?.hasAccount ?? false;

  // Login state
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Register state
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [registering, setRegistering] = useState(false);

  // One-time Recovery Key display modal
  const [issuedRecoveryKey, setIssuedRecoveryKey] = useState<string | null>(null);

  // Forgot Password Modal (Recovery Key only — text or .txt file)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetRecoveryKey, setResetRecoveryKey] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [uploadedKeyFileName, setUploadedKeyFileName] = useState<string | null>(null);

  const handleDisconnectFolder = async () => {
    await api.disconnectFolder();
    await refreshSetupStatus();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPassword) return;
    setLoggingIn(true);
    try {
      await api.login(loginPassword);
      setLoginPassword('');
      await refreshSetupStatus();
      if (!localStorage.getItem('daymark_seen_dev_note')) {
        setDeveloperNoteOpen(true);
      }
    } catch (err) {
      addToast({
        title: 'Unlock Failed',
        description: (err as Error).message,
        variant: 'error',
      });
    } finally {
      setLoggingIn(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    try {
      const res = await api.register({
        email,
        username,
        fullName,
        dob,
        password: regPassword,
      });
      setIssuedRecoveryKey(res.recoveryKey);
    } catch (err) {
      addToast({
        title: 'Registration Failed',
        description: (err as Error).message,
        variant: 'error',
      });
    } finally {
      setRegistering(false);
    }
  };

  const handleDownloadRecoveryKit = () => {
    if (!issuedRecoveryKey) return;
    const text = `DAYMARK RECOVERY KIT\n====================\nGmail: ${email}\nRecovery Key: ${issuedRecoveryKey}\nCreated: ${new Date().toISOString()}\n\nKeep this key safe. Without your password OR this Recovery Key, your encrypted DayMark vault cannot be decrypted.\n`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'DayMark-Recovery-Key.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRecoveryFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const match = text.match(/DM-[A-F0-9]{4}(?:-[A-F0-9]{4}){5}/i);
    if (!match) {
      addToast({
        title: 'Invalid Recovery Key File',
        description: 'Could not find a DM-XXXX-... recovery key inside this file.',
        variant: 'error',
      });
      return;
    }
    setResetRecoveryKey(match[0].toUpperCase());
    setUploadedKeyFileName(file.name);
    addToast({
      title: 'Recovery Key Loaded',
      description: `Extracted key from ${file.name}.`,
      variant: 'success',
    });
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.resetPassword({
        recoveryKey: resetRecoveryKey,
        newPassword: resetNewPass,
      });
      setForgotOpen(false);
      setResetRecoveryKey('');
      setResetNewPass('');
      setUploadedKeyFileName(null);
      addToast({
        title: 'Password Reset Complete',
        description: 'Your DEK has been re-wrapped with your new password.',
        variant: 'success',
      });
      await refreshSetupStatus();
    } catch (err) {
      addToast({ title: 'Reset Failed', description: (err as Error).message, variant: 'error' });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggleButton />
      </div>
      <div className="w-full max-w-xl rounded-lg border border-[var(--dm-border)] paper-grain book-shadow p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="bg-white rounded-lg px-5 py-3 border border-[var(--dm-border)] shadow-sm mb-3">
            <img src="/logo-colored.svg" alt="DayMark" className="h-20 w-auto" />
          </div>
          <p className="text-xs font-mono-code text-[var(--dm-ink-muted)] truncate max-w-full">
            Vault: {setupStatus?.databaseDir}
          </p>
          <button
            onClick={() => void handleDisconnectFolder()}
            className="mt-1 inline-flex items-center gap-1 text-xs text-[#C9A46A] hover:underline cursor-pointer"
          >
            <FolderSync className="w-3 h-3" /> Change Folder
          </button>
        </div>

        {hasAccount ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <GlassCard className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Lock className="w-4 h-4 text-[#C9A46A]" />
                <span>Unlock Your Encrypted Daily Book</span>
              </div>
              <Input
                label="Master Password"
                type="password"
                autoFocus
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your master password..."
              />
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs text-[var(--dm-ink-muted)] hover:text-[#C9A46A] cursor-pointer"
                >
                  Forgot Password?
                </button>
                <Button type="submit" variant="gold" disabled={loggingIn || !loginPassword}>
                  <KeyRound className="w-4 h-4" />
                  {loggingIn ? 'Decrypting...' : 'Unlock Vault'}
                </Button>
              </div>
            </GlassCard>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <GlassCard className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C9A46A]" />
                <h2 className="text-xl font-semibold">Create Your DayMark Vault</h2>
              </div>

              <Input
                label="Gmail Address (Locked)"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Full Name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Mercer"
                />
                <Input
                  label="Username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="alexm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Date of Birth"
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
                <Input
                  label="Master Password (min 8 chars)"
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="gold" disabled={registering}>
                  {registering ? 'Generating 256-bit Keys...' : 'Create Encrypted Vault'}
                </Button>
              </div>
            </GlassCard>
          </form>
        )}
      </div>

      {/* Recovery Key Kit Modal */}
      <Modal
        open={Boolean(issuedRecoveryKey)}
        onClose={() => {}}
        title="Save Your Recovery Key"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-700 dark:text-amber-300">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <p>
              This Recovery Key is shown <strong>once</strong>. DayMark uses strict zero-knowledge
              encryption—if you forget your password, you will need this Recovery Key (or the
              downloaded <code className="font-mono-code">.txt</code> file) to unlock your data.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[var(--dm-paper-alt)] border border-[var(--dm-border)] text-center font-mono-code text-lg font-bold tracking-wider select-all">
            {issuedRecoveryKey}
          </div>
          <div className="flex flex-wrap gap-2 justify-between">
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (issuedRecoveryKey) {
                    void navigator.clipboard.writeText(issuedRecoveryKey);
                    addToast({ title: 'Recovery Key copied', variant: 'success' });
                  }
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDownloadRecoveryKit}>
                <Download className="w-3.5 h-3.5" /> Download .txt
              </Button>
            </div>
            <Button
              variant="gold"
              onClick={() => {
                setIssuedRecoveryKey(null);
                void refreshSetupStatus().then(() => {
                  if (!localStorage.getItem('daymark_seen_dev_note')) {
                    setDeveloperNoteOpen(true);
                  }
                });
              }}
            >
              I Have Saved My Key — Open DayMark
            </Button>
          </div>
        </div>
      </Modal>

      {/* Forgot Password Modal — Recovery Key or .txt File Only */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Master Password"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <p className="text-xs text-[var(--dm-ink-muted)]">
            Enter your saved Recovery Key below, or upload your downloaded{' '}
            <code className="font-mono-code">DayMark-Recovery-Key.txt</code> file to unwrap and
            re-encrypt your vault.
          </p>

          <label className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[var(--dm-border)] hover:border-[#C9A46A] bg-[var(--dm-paper-alt)]/50 p-4 text-xs font-medium cursor-pointer transition-colors">
            <FileUp className="w-4 h-4 text-[#C9A46A]" />
            <span>
              {uploadedKeyFileName
                ? `Loaded: ${uploadedKeyFileName}`
                : 'Upload DayMark-Recovery-Key.txt'}
            </span>
            <input
              type="file"
              accept=".txt,text/plain"
              className="hidden"
              onChange={(e) => void handleRecoveryFileUpload(e.target.files?.[0])}
            />
          </label>

          <Input
            label="Recovery Key"
            required
            value={resetRecoveryKey}
            onChange={(e) => setResetRecoveryKey(e.target.value)}
            placeholder="DM-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
          />

          <Input
            label="New Master Password (min 8 chars)"
            type="password"
            required
            minLength={8}
            value={resetNewPass}
            onChange={(e) => setResetNewPass(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Reset &amp; Unlock
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
