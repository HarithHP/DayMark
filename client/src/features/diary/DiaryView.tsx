import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRightCircle,
  CheckCircle2,
  Circle,
  Download,
  FileText,
  Plus,
  Printer,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import type { DiaryEntry, DiaryTask, ProjectDailyLog } from '../../types';
import { Badge, Button, GlassCard, Input, TextArea } from '../../components/ui/Primitives';

function shiftYMD(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function DiaryView() {
  const selectedDate = useDayMarkStore((s) => s.selectedDate);
  const setSelectedDate = useDayMarkStore((s) => s.setSelectedDate);
  const diaryEntries = useDayMarkStore((s) => s.diaryEntries);
  const saveDiaryEntries = useDayMarkStore((s) => s.saveDiaryEntries);
  const projects = useDayMarkStore((s) => s.projects);
  const projectTypes = useDayMarkStore((s) => s.projectTypes);
  const addToast = useDayMarkStore((s) => s.addToast);

  const prevDateRef = useRef(selectedDate);
  const [pageDir, setPageDir] = useState<1 | -1>(1);

  useEffect(() => {
    if (selectedDate !== prevDateRef.current) {
      setPageDir(selectedDate > prevDateRef.current ? 1 : -1);
      prevDateRef.current = selectedDate;
    }
  }, [selectedDate]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProjectId, setNewTaskProjectId] = useState('');
  const [newTaskComment, setNewTaskComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);

  const currentEntry: DiaryEntry = useMemo(() => {
    return (
      diaryEntries.find((e) => e.date === selectedDate) ?? {
        id: selectedDate,
        date: selectedDate,
        generalNote: '',
        tasks: [],
        projectLogs: [],
        updatedAt: new Date().toISOString(),
      }
    );
  }, [diaryEntries, selectedDate]);

  const yesterdayDate = useMemo(() => shiftYMD(selectedDate, -1), [selectedDate]);
  const yesterdayPendingTasks = useMemo(() => {
    const yEntry = diaryEntries.find((e) => e.date === yesterdayDate);
    if (!yEntry) return [];
    const existingTitles = new Set(currentEntry.tasks.map((t) => t.title.toLowerCase()));
    return yEntry.tasks.filter(
      (t) => t.status === 'Pending' && !existingTitles.has(t.title.toLowerCase())
    );
  }, [diaryEntries, yesterdayDate, currentEntry.tasks]);

  const upsertEntry = async (nextEntry: DiaryEntry) => {
    const stamped = { ...nextEntry, updatedAt: new Date().toISOString() };
    const exists = diaryEntries.some((e) => e.date === selectedDate);
    const nextList = exists
      ? diaryEntries.map((e) => (e.date === selectedDate ? stamped : e))
      : [...diaryEntries, stamped];
    await saveDiaryEntries(nextList);
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const task: DiaryTask = {
      id: crypto.randomUUID(),
      title: newTaskTitle.trim(),
      status: 'Pending',
      projectId: newTaskProjectId || undefined,
      comment: newTaskComment.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setNewTaskTitle('');
    setNewTaskComment('');
    await upsertEntry({
      ...currentEntry,
      tasks: [...currentEntry.tasks, task],
    });
  };

  const handleToggleTask = async (taskId: string) => {
    const tasks = currentEntry.tasks.map((t) =>
      t.id === taskId
        ? { ...t, status: t.status === 'Completed' ? ('Pending' as const) : ('Completed' as const) }
        : t
    );
    await upsertEntry({ ...currentEntry, tasks });
  };

  const handleDeleteTask = async (taskId: string) => {
    const tasks = currentEntry.tasks.filter((t) => t.id !== taskId);
    await upsertEntry({ ...currentEntry, tasks });
  };

  const handleUpdateTaskComment = async (taskId: string, comment: string) => {
    const tasks = currentEntry.tasks.map((t) => (t.id === taskId ? { ...t, comment } : t));
    await upsertEntry({ ...currentEntry, tasks });
  };

  const handleRollOverYesterday = async () => {
    if (yesterdayPendingTasks.length === 0) return;
    const rolled: DiaryTask[] = yesterdayPendingTasks.map((t) => ({
      ...t,
      id: crypto.randomUUID(),
      rolledOverFrom: yesterdayDate,
      createdAt: new Date().toISOString(),
    }));
    await upsertEntry({
      ...currentEntry,
      tasks: [...currentEntry.tasks, ...rolled],
    });
    addToast({
      title: `Rolled over ${rolled.length} task(s)`,
      description: `Carried forward from ${yesterdayDate}.`,
      variant: 'success',
    });
  };

  const getProjectLog = (projectId: string): ProjectDailyLog => {
    return (
      currentEntry.projectLogs.find((l) => l.projectId === projectId) ?? {
        projectId,
        accomplished: '',
        blockers: '',
        noProgress: false,
        noProgressReason: '',
      }
    );
  };

  const updateProjectLog = async (projectId: string, patch: Partial<ProjectDailyLog>) => {
    const existing = getProjectLog(projectId);
    const updatedLog: ProjectDailyLog = { ...existing, ...patch };
    const hasEntry = currentEntry.projectLogs.some((l) => l.projectId === projectId);
    const nextLogs = hasEntry
      ? currentEntry.projectLogs.map((l) => (l.projectId === projectId ? updatedLog : l))
      : [...currentEntry.projectLogs, updatedLog];
    await upsertEntry({ ...currentEntry, projectLogs: nextLogs });
  };

  const exportMarkdown = () => {
    const lines: string[] = [
      `# DayMark Daily Log — ${selectedDate}`,
      '',
      '## Daily Tasks',
      ...(currentEntry.tasks.length
        ? currentEntry.tasks.map(
            (t) =>
              `- [${t.status === 'Completed' ? 'x' : ' '}] ${t.title}${
                t.comment ? ` — *${t.comment}*` : ''
              }`
          )
        : ['_No tasks recorded._']),
      '',
      '## Daily Reflection',
      currentEntry.generalNote || '_No general notes._',
      '',
      '## Project Progress',
    ];

    projects.forEach((p) => {
      const log = getProjectLog(p.id);
      if (log.noProgress || log.accomplished || log.blockers) {
        lines.push(`### ${p.name} (${p.status})`);
        if (log.noProgress) {
          lines.push(`- **No progress today:** ${log.noProgressReason || 'N/A'}`);
        } else {
          if (log.accomplished) lines.push(`- **Accomplished:** ${log.accomplished}`);
          if (log.blockers) lines.push(`- **Blockers / Pending:** ${log.blockers}`);
        }
        lines.push('');
      }
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DayMark-${selectedDate}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const prettyDate = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, [selectedDate]);

  const activeProjects = projects.filter((p) => p.status !== 'Completed');

  return (
    <div className="flex-1 flex flex-col min-h-0 [perspective:1600px]">
      <AnimatePresence mode="wait" custom={pageDir}>
        <motion.div
          key={selectedDate}
          custom={pageDir}
          variants={{
            enter: (dir: number) => ({
              opacity: 0,
              rotateY: dir > 0 ? -18 : 18,
              x: dir > 0 ? 36 : -36,
            }),
            center: {
              opacity: 1,
              rotateY: 0,
              x: 0,
            },
            exit: (dir: number) => ({
              opacity: 0,
              rotateY: dir > 0 ? 18 : -18,
              x: dir > 0 ? -36 : 36,
            }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'left center' }}
          className="space-y-5 overflow-y-auto pr-1 flex-1"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--dm-border)]">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setSelectedDate(shiftYMD(selectedDate, -1))}
                className="no-print p-2 rounded-md border border-[var(--dm-border)] hover:border-[#C9A46A] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors"
                title="Previous Day (Turn Page Back)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <p className="text-[11px] font-mono-code uppercase tracking-wider text-[#C9A46A]">
                  Daily Page • {selectedDate}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold">{prettyDate}</h1>
              </div>
              <button
                onClick={() => setSelectedDate(shiftYMD(selectedDate, 1))}
                className="no-print p-2 rounded-md border border-[var(--dm-border)] hover:border-[#C9A46A] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors"
                title="Next Day (Turn Page Forward)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="no-print flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={exportMarkdown}>
                <Download className="w-3.5 h-3.5" /> Export .MD
              </Button>
              <Button size="sm" variant="secondary" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </Button>
            </div>
          </div>

          {/* Carry-Forward Banner */}
          {yesterdayPendingTasks.length > 0 && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C9A46A]/50 bg-[#C9A46A]/10 px-4 py-3">
              <div className="text-xs">
                <strong className="text-[var(--dm-ink)]">
                  {yesterdayPendingTasks.length} uncompleted task(s)
                </strong>{' '}
                <span className="text-[var(--dm-ink-muted)]">
                  from yesterday ({yesterdayDate}) can be carried forward.
                </span>
              </div>
              <Button size="sm" variant="gold" onClick={() => void handleRollOverYesterday()}>
                <ArrowRightCircle className="w-3.5 h-3.5" /> Roll over to today
              </Button>
            </div>
          )}

          {/* Tasks Section */}
          <GlassCard className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Daily Tasks &amp; Checklist</h2>
              <span className="text-xs text-[var(--dm-ink-muted)]">
                {currentEntry.tasks.filter((t) => t.status === 'Completed').length} of{' '}
                {currentEntry.tasks.length} completed
              </span>
            </div>

            <form
              onSubmit={handleAddTask}
              className="no-print grid grid-cols-1 sm:grid-cols-[1fr_160px_auto] gap-2"
            >
              <Input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a task for today..."
              />
              <select
                value={newTaskProjectId}
                onChange={(e) => setNewTaskProjectId(e.target.value)}
                className="rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-xs text-[var(--dm-ink)] focus:outline-none focus:border-[#082340] dark:focus:border-[#C9A46A]"
              >
                <option value="">General (No project)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="primary" size="md">
                <Plus className="w-4 h-4" /> Add
              </Button>
            </form>

            <div className="space-y-2">
              {currentEntry.tasks.length === 0 ? (
                <p className="text-xs text-[var(--dm-ink-muted)] italic py-2">
                  No tasks added for this date yet.
                </p>
              ) : (
                currentEntry.tasks.map((task) => {
                  const proj = projects.find((p) => p.id === task.projectId);
                  const pType = proj
                    ? projectTypes.find((t) => t.id === proj.typeId)
                    : undefined;
                  return (
                    <div
                      key={task.id}
                      className="rounded-md border border-[var(--dm-border)] bg-[var(--dm-paper)] p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => void handleToggleTask(task.id)}
                          className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                        >
                          {task.status === 'Completed' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[var(--dm-ink-muted)] mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span
                              className={`text-sm font-medium ${
                                task.status === 'Completed'
                                  ? 'line-through text-[var(--dm-ink-muted)]'
                                  : ''
                              }`}
                            >
                              {task.title}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {proj && (
                                <Badge color={pType?.color || '#143663'}>{proj.name}</Badge>
                              )}
                              {task.rolledOverFrom && (
                                <Badge color="#C9A46A">Rolled from {task.rolledOverFrom}</Badge>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="no-print flex items-center gap-1">
                          <button
                            onClick={() =>
                              setEditingCommentId(editingCommentId === task.id ? null : task.id)
                            }
                            className="p-1.5 rounded-md text-[var(--dm-ink-muted)] hover:text-[#C9A46A] cursor-pointer"
                            title="Add/Edit comment"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => void handleDeleteTask(task.id)}
                            className="p-1.5 rounded-md text-[var(--dm-ink-muted)] hover:text-rose-500 cursor-pointer"
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {(task.comment || editingCommentId === task.id) && (
                        <div className="pl-6">
                          {editingCommentId === task.id ? (
                            <Input
                              value={task.comment || ''}
                              onChange={(e) =>
                                void handleUpdateTaskComment(task.id, e.target.value)
                              }
                              placeholder="Task note or comment..."
                              onBlur={() => setEditingCommentId(null)}
                            />
                          ) : (
                            <p className="text-xs text-[var(--dm-ink-muted)] italic">
                              “{task.comment}”
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </GlassCard>

          {/* General Daily Journal */}
          <GlassCard className="space-y-2">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#C9A46A]" /> Daily Journal &amp; Notes
            </h2>
            <TextArea
              rows={4}
              value={currentEntry.generalNote}
              onChange={(e) =>
                void upsertEntry({ ...currentEntry, generalNote: e.target.value })
              }
              placeholder="Write your thoughts, highlights, or key events for today..."
            />
          </GlassCard>

          {/* Project-Wise Daily Reflection */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold">Project-Wise Daily Progress Logs</h2>
            {activeProjects.length === 0 ? (
              <GlassCard>
                <p className="text-xs text-[var(--dm-ink-muted)]">
                  No active projects yet. Create projects in the <strong>Projects</strong> tab to
                  log daily progress against them.
                </p>
              </GlassCard>
            ) : (
              activeProjects.map((proj) => {
                const log = getProjectLog(proj.id);
                const pType = projectTypes.find((t) => t.id === proj.typeId);
                return (
                  <GlassCard key={proj.id} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: pType?.color || '#143663' }}
                        />
                        <h3 className="font-semibold text-sm">{proj.name}</h3>
                        {pType && <Badge color={pType.color}>{pType.name}</Badge>}
                      </div>

                      <label className="flex items-center gap-2 text-xs text-[var(--dm-ink-muted)] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={log.noProgress}
                          onChange={(e) =>
                            void updateProjectLog(proj.id, { noProgress: e.target.checked })
                          }
                          className="accent-[#082340] dark:accent-[#C9A46A]"
                        />
                        <span>No progress made today</span>
                      </label>
                    </div>

                    {log.noProgress ? (
                      <Input
                        label="Optional Reason"
                        value={log.noProgressReason || ''}
                        onChange={(e) =>
                          void updateProjectLog(proj.id, { noProgressReason: e.target.value })
                        }
                        placeholder="e.g., Focused on urgent client release instead..."
                      />
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <TextArea
                          label="What was accomplished today"
                          rows={2}
                          value={log.accomplished}
                          onChange={(e) =>
                            void updateProjectLog(proj.id, { accomplished: e.target.value })
                          }
                          placeholder="Completed API integration, reviewed PRs..."
                        />
                        <TextArea
                          label="Blockers / Pending items"
                          rows={2}
                          value={log.blockers}
                          onChange={(e) =>
                            void updateProjectLog(proj.id, { blockers: e.target.value })
                          }
                          placeholder="Waiting on staging credentials..."
                        />
                      </div>
                    )}
                  </GlassCard>
                );
              })
            )}
          </div>

          {/* Subtle Book Page Footer */}
          <div className="pt-2 border-t border-[var(--dm-border)] flex items-center justify-between text-[11px] font-mono-code text-[var(--dm-ink-muted)]">
            <span>DayMark Encrypted Folio</span>
            <span>{selectedDate}</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
