import type {
  BackupInfo,
  BrowseResult,
  DiaryEntry,
  Project,
  ProjectType,
  Reminder,
  SetupStatus,
  UserProfile,
  VaultCredential,
  VaultFileIndexItem,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options?.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    throw new ApiError(
      (data.error as string) || `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export const api = {
  // Setup
  getSetupStatus: () => request<SetupStatus>('/api/setup/status'),
  browseDirectories: (path?: string) =>
    request<BrowseResult>(
      `/api/setup/browse${path ? `?path=${encodeURIComponent(path)}` : ''}`
    ),
  nativePickFolder: () =>
    request<{ cancelled: boolean; path: string | null }>('/api/setup/native-pick', {
      method: 'POST',
    }),
  selectFolder: (folderPath: string, appendSubfolder = true) =>
    request<{ configured: boolean; databaseDir: string; hasAccount: boolean }>(
      '/api/setup/select-folder',
      {
        method: 'POST',
        body: JSON.stringify({ folderPath, appendSubfolder }),
      }
    ),
  disconnectFolder: () =>
    request<{ ok: boolean }>('/api/setup/disconnect', { method: 'POST' }),

  // Auth
  register: (payload: {
    email: string;
    username: string;
    fullName: string;
    dob: string;
    password: string;
  }) =>
    request<{ profile: UserProfile; recoveryKey: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (password: string) =>
    request<{ profile: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  lock: () => request<{ unlocked: boolean }>('/api/auth/lock', { method: 'POST' }),
  heartbeat: () =>
    request<{ unlocked: boolean; remainingLockSeconds: number }>('/api/auth/heartbeat', {
      method: 'POST',
    }),
  resetPassword: (payload: {
    recoveryKey: string;
    newPassword: string;
  }) =>
    request<{ profile: UserProfile | null }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Collections
  getBundleAll: () =>
    request<{
      profile: UserProfile | null;
      projectTypes: ProjectType[];
      projects: Project[];
      diaryEntries: DiaryEntry[];
      vaultCredentials: VaultCredential[];
      vaultFilesIndex: VaultFileIndexItem[];
      reminders: Reminder[];
    }>('/api/collections/bundle/all'),
  saveCollection: <T>(name: string, records: T[]) =>
    request<{ ok: boolean; count: number }>(`/api/collections/${name}`, {
      method: 'PUT',
      body: JSON.stringify({ records }),
    }),

  // Vault Files
  uploadVaultFile: (formData: FormData) =>
    request<{ file: VaultFileIndexItem }>('/api/vault/files', {
      method: 'POST',
      body: formData,
    }),
  deleteVaultFile: (id: string) =>
    request<{ ok: boolean }>(`/api/vault/files/${id}`, { method: 'DELETE' }),
  getVaultFileDownloadUrl: (id: string) => `/api/vault/files/${id}/download`,

  // Profile & Backups
  updateProfile: (payload: {
    username?: string;
    fullName?: string;
    dob?: string;
    avatarBase64?: string | null;
    autoLockMinutes?: number;
  }) =>
    request<{ profile: UserProfile; vaultFilesIndex?: VaultFileIndexItem[] }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean }>('/api/profile/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  listBackups: () => request<{ backups: BackupInfo[] }>('/api/profile/backups'),
};
