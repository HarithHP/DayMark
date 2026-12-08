import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  FolderKanban,
  KeyRound,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  User,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import type { ActiveTab } from '../../types';
import { DiaryCalendar } from '../calendar/DiaryCalendar';
import { ThemeToggleButton } from '../ui/ThemeToggleButton';
import { SriLankaClock } from '../ui/SriLankaClock';

const TABS: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'diary', label: 'Diary', icon: BookOpen },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'vault', label: 'Vault', icon: KeyRound },
  { id: 'reminders', label: 'Reminders', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BookLayout({
  remainingLockSeconds,
  children,
}: {
  remainingLockSeconds: number;
  children: React.ReactNode;
}) {
  const activeTab = useDayMarkStore((s) => s.activeTab);
  const setActiveTab = useDayMarkStore((s) => s.setActiveTab);
  const selectedDate = useDayMarkStore((s) => s.selectedDate);
  const setCommandPaletteOpen = useDayMarkStore((s) => s.setCommandPaletteOpen);
  const setDeveloperNoteOpen = useDayMarkStore((s) => s.setDeveloperNoteOpen);
  const lockVault = useDayMarkStore((s) => s.lockVault);
  const profile = useDayMarkStore((s) => s.profile);
  const diaryEntries = useDayMarkStore((s) => s.diaryEntries);
  const projects = useDayMarkStore((s) => s.projects);
  const reminders = useDayMarkStore((s) => s.reminders);

  const selectedEntry = diaryEntries.find((e) => e.date === selectedDate);
  const completedTasks = selectedEntry?.tasks.filter((t) => t.status === 'Completed').length ?? 0;
  const totalTasks = selectedEntry?.tasks.length ?? 0;
  const activeProjectsCount = projects.filter((p) => p.status === 'Active').length;
  const activeReminders = reminders.filter((r) => r.active);

  const mins = Math.floor(remainingLockSeconds / 60);
  const secs = remainingLockSeconds % 60;
  const lockTimerLabel = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-3 py-2.5 sm:px-5 sm:py-3.5">
      {/* Top Floating Utility Bar */}
      <header className="no-print w-full max-w-[1720px] flex flex-wrap items-center justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-3">
          <div className="h-11 px-3 rounded-lg bg-white border border-[var(--dm-border)] flex items-center gap-2 shadow-sm">
            <img src="/logo-transparent.svg" alt="DayMark" className="h-9 w-auto" />
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[var(--dm-ink-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>AES-256-GCM Unlocked</span>
            <span className="opacity-40">•</span>
            <span className="font-mono-code">Auto-lock {lockTimerLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SriLankaClock />

          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--dm-border)] bg-[var(--dm-glass)] backdrop-blur-md text-xs text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] hover:border-[#C9A46A]/60 transition-all cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Quick Jump</span>
            <kbd className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">
              Ctrl+K
            </kbd>
          </button>

          <ThemeToggleButton />

          <button
            onClick={() => setDeveloperNoteOpen(true)}
            className="p-2 rounded-lg border border-[var(--dm-border)] bg-[var(--dm-glass)] backdrop-blur-md text-[#C9A46A] hover:border-[#C9A46A]/60 transition-all cursor-pointer"
            title="Developer's Note"
            aria-label="Open Developer's Note"
          >
            <Mail className="w-4 h-4" />
          </button>

          <button
            onClick={() => void lockVault()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#082340] text-white dark:bg-[#143663] dark:text-white hover:bg-[#0e355e] dark:hover:bg-[#1b4680] text-xs font-medium transition-all cursor-pointer shadow-sm"
          >
            <Lock className="w-3.5 h-3.5 text-[#C9A46A]" />
            <span>Lock Vault</span>
          </button>
        </div>
      </header>

      {/* Open Book Container — Fixed Viewport Height so Tabs Never Resize */}
      <div className="relative w-full max-w-[1720px] flex items-stretch">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[360px_20px_1fr] xl:grid-cols-[400px_22px_1fr] rounded-lg border border-[var(--dm-border)] book-pages-stack paper-grain overflow-hidden lg:h-[calc(100vh-88px)] min-h-[640px] relative">
          {/* LEFT PAGE: Calendar, Daily Overview, Reminders */}
          <aside className="no-print p-5 flex flex-col gap-4 border-b lg:border-b-0 border-[var(--dm-border)] bg-[var(--dm-paper)] lg:overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                {profile?.avatarBase64 ? (
                  <img
                    src={profile.avatarBase64}
                    alt={profile.fullName}
                    className="w-10 h-10 rounded-lg object-cover border border-[#C9A46A]"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#082340] dark:bg-[#143663] text-[#C9A46A] flex items-center justify-center text-base font-bold">
                    {profile?.fullName?.charAt(0).toUpperCase() || 'D'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--dm-ink-muted)] truncate">
                    @{profile?.username || 'daymark'}
                  </p>
                  <h2 className="text-base font-semibold truncate">
                    {profile?.fullName || 'My Daily Book'}
                  </h2>
                </div>
              </div>
              <span className="text-[10px] font-mono-code uppercase tracking-widest text-[var(--dm-ink-muted)]">
                Index
              </span>
            </div>

            {/* Interactive Monthly Calendar with Month Transition */}
            <DiaryCalendar />

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-md border border-[var(--dm-border)] bg-[var(--dm-paper-alt)]/70 p-2.5 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[var(--dm-ink-muted)]">
                  Tasks
                </p>
                <p className="text-lg font-bold text-[var(--dm-ink)]">
                  {completedTasks}/{totalTasks}
                </p>
              </div>
              <div className="rounded-md border border-[var(--dm-border)] bg-[var(--dm-paper-alt)]/70 p-2.5 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[var(--dm-ink-muted)]">
                  Projects
                </p>
                <p className="text-lg font-bold text-[var(--dm-ink)]">
                  {activeProjectsCount}
                </p>
              </div>
              <div className="rounded-md border border-[var(--dm-border)] bg-[var(--dm-paper-alt)]/70 p-2.5 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[var(--dm-ink-muted)]">
                  Alerts
                </p>
                <p className="text-lg font-bold text-[#C9A46A]">
                  {activeReminders.length}
                </p>
              </div>
            </div>

            {/* Upcoming Reminders Snapshot */}
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)]">
                  Active Reminders
                </span>
                <button
                  onClick={() => setActiveTab('reminders')}
                  className="text-xs font-medium text-[#082340] dark:text-[#C9A46A] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>
              <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
                {activeReminders.length === 0 ? (
                  <p className="text-xs text-[var(--dm-ink-muted)] italic py-2">
                    No active reminders scheduled.
                  </p>
                ) : (
                  activeReminders.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start gap-2.5 rounded-md border border-[var(--dm-border)] bg-[var(--dm-paper-alt)]/60 p-2.5"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#C9A46A] mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{r.title}</p>
                        <p className="text-[11px] text-[var(--dm-ink-muted)]">
                          {new Date(r.dueAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          • {r.pattern}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Selected Day Task Mini-Preview */}
            {selectedEntry && selectedEntry.tasks.length > 0 && (
              <div className="pt-2 border-t border-[var(--dm-border)]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)] mb-1.5">
                  {selectedDate} Highlights
                </p>
                <div className="space-y-1">
                  {selectedEntry.tasks.slice(0, 3).map((t) => (
                    <div key={t.id} className="flex items-center gap-2 text-xs">
                      {t.status === 'Completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-[var(--dm-ink-muted)] shrink-0" />
                      )}
                      <span
                        className={`truncate ${
                          t.status === 'Completed'
                            ? 'line-through text-[var(--dm-ink-muted)]'
                            : ''
                        }`}
                      >
                        {t.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* CENTRAL BOOK SPINE + BOOKMARK RIBBON */}
          <div
            className="no-print hidden lg:flex flex-col items-center justify-between py-0 relative select-none"
            style={{ background: 'var(--dm-spine)' }}
          >
            <div className="w-3 h-14 bg-gradient-to-b from-[#9c7438] to-[#C9A46A] shadow-md relative">
              <div className="absolute -bottom-2 left-0 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[8px] border-l-transparent border-r-transparent border-b-[var(--dm-paper)] opacity-80" />
            </div>
            <div className="w-[1px] flex-1 my-4 bg-[var(--dm-border)]" />
            <div className="w-1.5 h-8 rounded-sm bg-[#C9A46A]/40 mb-4" />
          </div>

          {/* RIGHT PAGE: Active Workspace — Fixed Height, Internal Scroll */}
          <main className="p-5 sm:p-7 flex flex-col min-w-0 min-h-0 bg-[var(--dm-paper)] relative [perspective:1400px] overflow-hidden">
            {/* Mobile / Tablet Tab Bar */}
            <div className="no-print flex lg:hidden items-center gap-1.5 overflow-x-auto pb-3 mb-4 border-b border-[var(--dm-border)] shrink-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#082340] text-white dark:bg-[#143663] dark:text-white'
                        : 'text-[var(--dm-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, rotateY: -5, x: 14 }}
                animate={{ opacity: 1, rotateY: 0, x: 0 }}
                exit={{ opacity: 0, rotateY: 5, x: -10 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'left center' }}
                className="flex-1 flex flex-col min-h-0 overflow-hidden"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* DESKTOP RIGHT MARGIN BOOKMARK TABS */}
        <nav className="no-print hidden lg:flex flex-col gap-2 pt-12 -ml-0.5 z-10">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group flex items-center gap-2.5 pl-4 pr-4 py-2.5 rounded-r-lg border border-l-0 transition-all cursor-pointer shadow-sm ${
                  active
                    ? 'bg-[#082340] text-white border-[#082340] dark:bg-[#143663] dark:text-white dark:border-[#1b4680] translate-x-1 font-semibold'
                    : 'bg-[var(--dm-paper)] text-[var(--dm-ink-muted)] border-[var(--dm-border)] hover:text-[var(--dm-ink)] hover:translate-x-0.5'
                }`}
                title={tab.label}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#C9A46A]' : ''}`} />
                <span className="text-xs tracking-wide">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
