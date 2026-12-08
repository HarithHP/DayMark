import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCircle2, Info, AlertTriangle, X, Clock } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import { computeNextDueDate } from '../../hooks/useReminders';
import { Button } from './Primitives';

export function ToastStack() {
  const toasts = useDayMarkStore((s) => s.toasts);
  const removeToast = useDayMarkStore((s) => s.removeToast);
  const activeReminder = useDayMarkStore((s) => s.activeReminderAlert);
  const setActiveReminder = useDayMarkStore((s) => s.setActiveReminderAlert);
  const reminders = useDayMarkStore((s) => s.reminders);
  const saveReminders = useDayMarkStore((s) => s.saveReminders);

  const handleSnooze = async (minutes: number) => {
    if (!activeReminder) return;
    const snoozedUntil = new Date(Date.now() + minutes * 60_000).toISOString();
    const next = reminders.map((r) =>
      r.id === activeReminder.id ? { ...r, snoozedUntil } : r
    );
    setActiveReminder(null);
    await saveReminders(next);
  };

  const handleDismiss = async () => {
    if (!activeReminder) return;
    const nextDue = computeNextDueDate(activeReminder, new Date());
    const next = reminders.map((r) => {
      if (r.id !== activeReminder.id) return r;
      if (!nextDue) return { ...r, active: false, snoozedUntil: undefined };
      return { ...r, dueAt: nextDue, snoozedUntil: undefined };
    });
    setActiveReminder(null);
    await saveReminders(next);
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {activeReminder && (
          <motion.div
            key={`rem-${activeReminder.id}`}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="pointer-events-auto rounded-lg border-2 border-[#C9A46A] bg-[var(--dm-paper)] p-4 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-[#C9A46A]/20 p-2 text-[#C9A46A]">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A46A]">
                  DayMark Reminder
                </p>
                <h4 className="font-semibold text-sm text-[var(--dm-ink)] truncate">
                  {activeReminder.title}
                </h4>
                {activeReminder.description && (
                  <p className="text-xs text-[var(--dm-ink-muted)] mt-0.5 line-clamp-2">
                    {activeReminder.description}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => void handleSnooze(10)}>
                <Clock className="w-3 h-3" /> 10m
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void handleSnooze(60)}>
                1h
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void handleSnooze(24 * 60)}>
                Tomorrow
              </Button>
              <Button size="sm" variant="gold" onClick={() => void handleDismiss()}>
                Done
              </Button>
            </div>
          </motion.div>
        )}

        {toasts.map((t) => {
          const Icon =
            t.variant === 'success'
              ? CheckCircle2
              : t.variant === 'warning' || t.variant === 'error'
                ? AlertTriangle
                : Info;
          const color =
            t.variant === 'success'
              ? 'text-emerald-500'
              : t.variant === 'warning'
                ? 'text-amber-500'
                : t.variant === 'error'
                  ? 'text-rose-500'
                  : 'text-[#143663] dark:text-[#C9A46A]';

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="pointer-events-auto flex items-start gap-3 rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] p-3.5 shadow-xl"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--dm-ink)]">{t.title}</p>
                {t.description && (
                  <p className="text-xs text-[var(--dm-ink-muted)] mt-0.5">{t.description}</p>
                )}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
