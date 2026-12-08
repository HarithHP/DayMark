export type ThemeMode = 'light' | 'dark';

export type ActiveTab = 'diary' | 'projects' | 'vault' | 'reminders' | 'profile';

export interface SetupStatus {
  configured: boolean;
  databaseDir: string | null;
  hasAccount: boolean;
  unlocked: boolean;
  remainingLockSeconds: number;
}

export interface DirEntryInfo {
  name: string;
  path: string;
  isDayMarkDb: boolean;
}

export interface BrowseResult {
  currentPath: string;
  parentPath: string | null;
  directories: DirEntryInfo[];
  isDayMarkDb: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  fullName: string;
  dob: string;
  avatarBase64?: string;
  autoLockMinutes: number;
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
  id: string;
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
  dueAt: string;
  pattern: RecurrencePattern;
  weeklyDays?: number[];
  customIntervalDays?: number;
  projectId?: string;
  active: boolean;
  snoozedUntil?: string;
  lastTriggeredAt?: string;
  createdAt: string;
}

export interface BackupInfo {
  name: string;
  sizeBytes: number;
  mtime: string;
}
