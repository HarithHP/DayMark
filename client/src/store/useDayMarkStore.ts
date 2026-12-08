import { create } from 'zustand';
import { api, ApiError } from '../services/api';
import type {
  ActiveTab,
  DiaryEntry,
  Project,
  ProjectType,
  Reminder,
  SetupStatus,
  ThemeMode,
  UserProfile,
  VaultCredential,
  VaultFileIndexItem,
} from '../types';

export interface AppToast {
  id: string;
  title: string;
  description?: string;
  variant?: 'info' | 'success' | 'warning' | 'error';
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getInitialTheme(): ThemeMode {
  const saved = localStorage.getItem('daymark_theme');
  return saved === 'dark' ? 'dark' : 'light';
}

interface DayMarkState {
  // Boot & Auth
  loadingBoot: boolean;
  loadingBundle: boolean;
  setupStatus: SetupStatus | null;
  theme: ThemeMode;
  activeTab: ActiveTab;
  selectedDate: string;
  commandPaletteOpen: boolean;
  developerNoteOpen: boolean;

  // Decrypted session data (in-memory only!)
  profile: UserProfile | null;
  projectTypes: ProjectType[];
  projects: Project[];
  diaryEntries: DiaryEntry[];
  vaultCredentials: VaultCredential[];
  vaultFilesIndex: VaultFileIndexItem[];
  reminders: Reminder[];

  // Notifications
  toasts: AppToast[];
  activeReminderAlert: Reminder | null;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedDate: (date: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setDeveloperNoteOpen: (open: boolean) => void;
  addToast: (toast: Omit<AppToast, 'id'>) => void;
  removeToast: (id: string) => void;
  setActiveReminderAlert: (reminder: Reminder | null) => void;

  refreshSetupStatus: () => Promise<void>;
  loadUnlockedBundle: () => Promise<void>;
  lockVault: () => Promise<void>;
  clearDecryptedMemory: () => void;

  setProfile: (profile: UserProfile | null) => void;
  saveProjectTypes: (records: ProjectType[]) => Promise<void>;
  saveProjects: (records: Project[]) => Promise<void>;
  saveDiaryEntries: (records: DiaryEntry[]) => Promise<void>;
  saveVaultCredentials: (records: VaultCredential[]) => Promise<void>;
  setVaultFilesIndex: (records: VaultFileIndexItem[]) => void;
  saveReminders: (records: Reminder[]) => Promise<void>;
}

export const useDayMarkStore = create<DayMarkState>((set, get) => ({
  loadingBoot: true,
  loadingBundle: false,
  setupStatus: null,
  theme: getInitialTheme(),
  activeTab: 'diary',
  selectedDate: getTodayDateString(),
  commandPaletteOpen: false,
  developerNoteOpen: false,

  profile: null,
  projectTypes: [],
  projects: [],
  diaryEntries: [],
  vaultCredentials: [],
  vaultFilesIndex: [],
  reminders: [],

  toasts: [],
  activeReminderAlert: null,

  setTheme: (theme) => {
    localStorage.setItem('daymark_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },

  setActiveTab: (activeTab) => set({ activeTab }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setDeveloperNoteOpen: (developerNoteOpen) => set({ developerNoteOpen }),

  addToast: (toast) => {
    const id = crypto.randomUUID();
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 5000);
  },

  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  setActiveReminderAlert: (activeReminderAlert) => set({ activeReminderAlert }),

  clearDecryptedMemory: () =>
    set({
      profile: null,
      projectTypes: [],
      projects: [],
      diaryEntries: [],
      vaultCredentials: [],
      vaultFilesIndex: [],
      reminders: [],
      activeReminderAlert: null,
      commandPaletteOpen: false,
      developerNoteOpen: false,
    }),

  refreshSetupStatus: async () => {
    try {
      const status = await api.getSetupStatus();
      set({ setupStatus: status, loadingBoot: false });
      if (status.unlocked) {
        await get().loadUnlockedBundle();
      } else {
        get().clearDecryptedMemory();
      }
    } catch {
      set({ loadingBoot: false });
    }
  },

  loadUnlockedBundle: async () => {
    set({ loadingBundle: true });
    try {
      const bundle = await api.getBundleAll();
      set({
        profile: bundle.profile,
        projectTypes: bundle.projectTypes,
        projects: bundle.projects,
        diaryEntries: bundle.diaryEntries,
        vaultCredentials: bundle.vaultCredentials,
        vaultFilesIndex: bundle.vaultFilesIndex,
        reminders: bundle.reminders,
        loadingBundle: false,
      });
    } catch (err) {
      set({ loadingBundle: false });
      if (err instanceof ApiError && err.status === 401) {
        get().clearDecryptedMemory();
        set((s) => ({
          setupStatus: s.setupStatus
            ? { ...s.setupStatus, unlocked: false, remainingLockSeconds: 0 }
            : null,
        }));
      }
    }
  },

  lockVault: async () => {
    await api.lock().catch(() => {});
    get().clearDecryptedMemory();
    set((s) => ({
      setupStatus: s.setupStatus
        ? { ...s.setupStatus, unlocked: false, remainingLockSeconds: 0 }
        : null,
    }));
  },

  setProfile: (profile) => set({ profile }),

  saveProjectTypes: async (records) => {
    set({ projectTypes: records });
    await api.saveCollection('project_types', records);
  },

  saveProjects: async (records) => {
    set({ projects: records });
    await api.saveCollection('projects', records);
  },

  saveDiaryEntries: async (records) => {
    set({ diaryEntries: records });
    await api.saveCollection('diary_entries', records);
  },

  saveVaultCredentials: async (records) => {
    set({ vaultCredentials: records });
    await api.saveCollection('vault_credentials', records);
  },

  setVaultFilesIndex: (records) => set({ vaultFilesIndex: records }),

  saveReminders: async (records) => {
    set({ reminders: records });
    await api.saveCollection('reminders', records);
  },
}));
