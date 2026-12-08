import { useEffect } from 'react';
import { useDayMarkStore } from '../store/useDayMarkStore';
import type { Reminder } from '../types';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.12);
      gain.gain.setValueAtTime(0.08, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.46);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export function computeNextDueDate(reminder: Reminder, fromDate: Date): string | null {
  const next = new Date(fromDate.getTime());
  switch (reminder.pattern) {
    case 'once':
      return null;
    case 'daily':
      next.setDate(next.getDate() + 1);
      return next.toISOString();
    case 'weekdays': {
      do {
        next.setDate(next.getDate() + 1);
      } while (next.getDay() === 0 || next.getDay() === 6);
      return next.toISOString();
    }
    case 'weekly': {
      const days = reminder.weeklyDays?.length ? reminder.weeklyDays : [next.getDay()];
      for (let i = 1; i <= 7; i++) {
        next.setDate(next.getDate() + 1);
        if (days.includes(next.getDay())) return next.toISOString();
      }
      return next.toISOString();
    }
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      return next.toISOString();
    case 'custom': {
      const interval = Math.max(1, reminder.customIntervalDays ?? 1);
      next.setDate(next.getDate() + interval);
      return next.toISOString();
    }
    default:
      return null;
  }
}

export function useReminders(unlocked: boolean) {
  const reminders = useDayMarkStore((s) => s.reminders);
  const saveReminders = useDayMarkStore((s) => s.saveReminders);
  const setActiveReminderAlert = useDayMarkStore((s) => s.setActiveReminderAlert);

  useEffect(() => {
    if (!unlocked) return;

    const checkReminders = () => {
      const now = Date.now();
      const current = useDayMarkStore.getState().reminders;
      const due = current.find((r) => {
        if (!r.active) return false;
        const targetTime = r.snoozedUntil
          ? new Date(r.snoozedUntil).getTime()
          : new Date(r.dueAt).getTime();
        if (Number.isNaN(targetTime) || targetTime > now) return false;
        if (r.lastTriggeredAt) {
          const last = new Date(r.lastTriggeredAt).getTime();
          if (now - last < 55_000) return false;
        }
        return true;
      });

      if (!due) return;

      playGentleChime();
      setActiveReminderAlert(due);

      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`DayMark Reminder: ${due.title}`, {
          body: due.description || 'Scheduled reminder is due now.',
          icon: '/logo-transparent.svg',
        });
      }

      const updatedList = current.map((r) =>
        r.id === due.id
          ? { ...r, lastTriggeredAt: new Date(now).toISOString(), snoozedUntil: undefined }
          : r
      );
      void saveReminders(updatedList);
    };

    checkReminders();
    const interval = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [unlocked, reminders.length, saveReminders, setActiveReminderAlert]);
}
