import React, { useState } from 'react';
import { Bell, BellRing, Plus, Trash2, Power } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import type { RecurrencePattern, Reminder } from '../../types';
import { Badge, Button, GlassCard, Input, Modal, TextArea } from '../../components/ui/Primitives';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function RemindersView() {
  const reminders = useDayMarkStore((s) => s.reminders);
  const saveReminders = useDayMarkStore((s) => s.saveReminders);
  const projects = useDayMarkStore((s) => s.projects);
  const setActiveReminderAlert = useDayMarkStore((s) => s.setActiveReminderAlert);
  const addToast = useDayMarkStore((s) => s.addToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueLocal, setDueLocal] = useState(() => {
    const d = new Date(Date.now() + 30 * 60_000);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const [pattern, setPattern] = useState<RecurrencePattern>('once');
  const [weeklyDays, setWeeklyDays] = useState<number[]>([1, 3, 5]);
  const [customIntervalDays, setCustomIntervalDays] = useState(3);
  const [projectId, setProjectId] = useState('');

  const handleRequestNotifications = async () => {
    if (!('Notification' in window)) {
      addToast({ title: 'Browser does not support Desktop Notifications', variant: 'warning' });
      return;
    }
    const perm = await Notification.requestPermission();
    addToast({
      title: `Notification permission: ${perm}`,
      variant: perm === 'granted' ? 'success' : 'warning',
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueLocal) return;
    const item: Reminder = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim() || undefined,
      dueAt: new Date(dueLocal).toISOString(),
      pattern,
      weeklyDays: pattern === 'weekly' ? weeklyDays : undefined,
      customIntervalDays: pattern === 'custom' ? customIntervalDays : undefined,
      projectId: projectId || undefined,
      active: true,
      createdAt: new Date().toISOString(),
    };
    await saveReminders([item, ...reminders]);
    setTitle('');
    setDescription('');
    setModalOpen(false);
  };

  const toggleActive = async (id: string) => {
    await saveReminders(
      reminders.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  };

  const handleDelete = async (id: string) => {
    await saveReminders(reminders.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-5 overflow-y-auto pr-1">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--dm-border)]">
        <div>
          <h1 className="text-2xl font-bold">Smart Reminders</h1>
          <p className="text-xs text-[var(--dm-ink-muted)]">
            One-time and recurring schedules with desktop notifications, chimes, and snooze.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => void handleRequestNotifications()}>
            <BellRing className="w-3.5 h-3.5" /> Enable OS Alerts
          </Button>
          <Button variant="gold" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> New Reminder
          </Button>
        </div>
      </div>

      {reminders.length === 0 ? (
        <GlassCard className="text-center py-10">
          <Bell className="w-8 h-8 text-[#C9A46A] mx-auto mb-2" />
          <p className="font-serif-book text-xl font-semibold">No Reminders Scheduled</p>
          <p className="text-xs text-[var(--dm-ink-muted)]">
            Create daily standup pings, bill reminders, or project deadline alerts.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {reminders.map((r) => {
            const proj = projects.find((p) => p.id === r.projectId);
            return (
              <GlassCard
                key={r.id}
                className={`flex flex-wrap items-center justify-between gap-3 ${
                  !r.active ? 'opacity-60' : ''
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-sm">{r.title}</h3>
                    <Badge color="#C9A46A">{r.pattern}</Badge>
                    {proj && <Badge color="#6366F1">{proj.name}</Badge>}
                  </div>
                  {r.description && (
                    <p className="text-xs text-[var(--dm-ink-muted)]">{r.description}</p>
                  )}
                  <p className="text-xs font-mono-code text-[var(--dm-ink-muted)]">
                    Next: {new Date(r.snoozedUntil || r.dueAt).toLocaleString()}
                    {r.snoozedUntil ? ' (Snoozed)' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setActiveReminderAlert(r)}
                  >
                    Test Alert
                  </Button>
                  <button
                    onClick={() => void toggleActive(r.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      r.active ? 'text-emerald-500' : 'text-[var(--dm-ink-muted)]'
                    }`}
                    title={r.active ? 'Pause reminder' : 'Activate reminder'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => void handleDelete(r.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--dm-ink-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule New Reminder"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <Input
            label="Reminder Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Daily End-of-Day Log, Renew SSL Certificate"
          />
          <TextArea
            label="Details (Optional)"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Date & Time"
              type="datetime-local"
              required
              value={dueLocal}
              onChange={(e) => setDueLocal(e.target.value)}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Recurrence
              </label>
              <select
                value={pattern}
                onChange={(e) => setPattern(e.target.value as RecurrencePattern)}
                className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-sm"
              >
                <option value="once">One-Time</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekly">Weekly (Specific Days)</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom Interval (Days)</option>
              </select>
            </div>
          </div>

          {pattern === 'weekly' && (
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)] block mb-1.5">
                Days of Week
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DAY_LABELS.map((lbl, idx) => {
                  const selected = weeklyDays.includes(idx);
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() =>
                        setWeeklyDays((prev) =>
                          prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                        selected
                          ? 'bg-[#082340] text-white border-[#082340] dark:bg-[#143663] dark:text-white dark:border-[#1b4680]'
                          : 'border-[var(--dm-border)] text-[var(--dm-ink-muted)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {pattern === 'custom' && (
            <Input
              label="Repeat Every X Days"
              type="number"
              min={1}
              value={customIntervalDays}
              onChange={(e) => setCustomIntervalDays(Number(e.target.value))}
            />
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
              Link to Project (Optional)
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Schedule Reminder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
