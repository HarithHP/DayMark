export type CollectionName =
  | 'users'
  | 'project_types'
  | 'projects'
  | 'diary_entries'
  | 'vault_credentials'
  | 'vault_files_index'
  | 'reminders';

export interface WrappedKey {
  kdf: 'pbkdf2-sha512';
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  authTag: string; // base64
  ciphertext: string; // base64
}

export interface MetaFile {
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  email: string;
  passwordWrappedDEK: WrappedKey;
  recoveryWrappedDEK: WrappedKey;
}

export interface EncryptedEnvelope {
  v: number;
  salt: string; // base64 (16 bytes)
  iv: string; // base64 (12 bytes)
  authTag: string; // base64 (16 bytes)
  ciphertext: string; // base64
}

export interface UserProfile {
  id: string;
  email: string; // Locked Gmail
  username: string;
  fullName: string;
  dob: string;
  avatarBase64?: string;
  autoLockMinutes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectType {
  id: string;
  name: string;
  color: string;
  icon?: string;
  createdAt: string;
}

export type ProjectStatus = 'Active' | 'On Hold' | 'Completed';

export interface Project {
  id: string;
  name: string;
  description: string;
  typeId: string;
  status: ProjectStatus;
  targetDeadline?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiaryTask {
  id: string;
  title: string;
  status: 'Pending' | 'Completed';
  comment?: string;
  projectId?: string;
  rolledOverFrom?: string;
  createdAt: string;
}

export interface ProjectDailyLog {
  projectId: string;
  accomplished: string;
  blockers: string;
  noProgress: boolean;
  noProgressReason?: string;
}

export interface DiaryEntry {
  id: string; // YYYY-MM-DD
  date: string; // YYYY-MM-DD
  generalNote: string;
  mood?: string;
  tasks: DiaryTask[];
  projectLogs: ProjectDailyLog[];
  updatedAt: string;
}

export interface VaultCredential {
  id: string;
  category: 'project' | 'personal';
  projectId?: string;
  title: string;
  urlOrHost: string;
  username: string;
  password: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultFileIndexItem {
  id: string; // UUID matching vault_blobs/<id>.bin
  category: 'project' | 'personal';
  projectId?: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  tags: string[];
  notes?: string;
  createdAt: string;
}

export type RecurrencePattern =
  | 'once'
  | 'daily'
  | 'weekdays'
  | 'weekly'
  | 'monthly'
  | 'custom';

export interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueAt: string; // ISO timestamp
  pattern: RecurrencePattern;
  weeklyDays?: number[]; // 0-6 (Sun-Sat)
  customIntervalDays?: number;
  projectId?: string;
  active: boolean;
  snoozedUntil?: string;
  lastTriggeredAt?: string;
  createdAt: string;
}
