import { useEffect } from 'react';
import { useDayMarkStore } from './store/useDayMarkStore';
import { useAutoLock } from './hooks/useAutoLock';
import { useReminders } from './hooks/useReminders';
import { FolderSetupWizard } from './features/setup/FolderSetupWizard';
import { AuthScreen } from './features/auth/AuthScreen';
import { BookLayout } from './components/book/BookLayout';
import { DiaryView } from './features/diary/DiaryView';
import { ProjectsView } from './features/projects/ProjectsView';
import { VaultView } from './features/vault/VaultView';
import { RemindersView } from './features/reminders/RemindersView';
import { ProfileView } from './features/profile/ProfileView';
import { ToastStack } from './components/ui/ToastStack';
import { CommandPalette } from './components/ui/CommandPalette';
import { BookSkeleton } from './components/ui/BookSkeleton';
import { AnimatedBackground } from './components/ui/AnimatedBackground';
import { DeveloperNoteModal } from './components/ui/DeveloperNoteModal';

export function App() {
  const loadingBoot = useDayMarkStore((s) => s.loadingBoot);
  const loadingBundle = useDayMarkStore((s) => s.loadingBundle);
  const setupStatus = useDayMarkStore((s) => s.setupStatus);
  const activeTab = useDayMarkStore((s) => s.activeTab);
  const theme = useDayMarkStore((s) => s.theme);
  const refreshSetupStatus = useDayMarkStore((s) => s.refreshSetupStatus);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    void refreshSetupStatus();
  }, [refreshSetupStatus]);

  const unlocked = Boolean(setupStatus?.unlocked);
  const remainingLockSeconds = useAutoLock(unlocked);
  useReminders(unlocked);

  let content = null;

  if (loadingBoot || !setupStatus || (unlocked && loadingBundle)) {
    content = <BookSkeleton />;
  } else if (!setupStatus.configured) {
    content = <FolderSetupWizard />;
  } else if (!setupStatus.unlocked) {
    content = <AuthScreen />;
  } else {
    content = (
      <BookLayout remainingLockSeconds={remainingLockSeconds}>
        {activeTab === 'diary' && <DiaryView />}
        {activeTab === 'projects' && <ProjectsView />}
        {activeTab === 'vault' && <VaultView />}
        {activeTab === 'reminders' && <RemindersView />}
        {activeTab === 'profile' && <ProfileView />}
      </BookLayout>
    );
  }

  return (
    <>
      <AnimatedBackground />
      <div className="relative z-10 min-h-screen">{content}</div>
      <CommandPalette />
      <DeveloperNoteModal />
      <ToastStack />
    </>
  );
}

export default App;
