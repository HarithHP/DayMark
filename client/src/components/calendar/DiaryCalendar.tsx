import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatYMD(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DiaryCalendar() {
  const selectedDate = useDayMarkStore((s) => s.selectedDate);
  const setSelectedDate = useDayMarkStore((s) => s.setSelectedDate);
  const setActiveTab = useDayMarkStore((s) => s.setActiveTab);
  const diaryEntries = useDayMarkStore((s) => s.diaryEntries);
  const projects = useDayMarkStore((s) => s.projects);
  const projectTypes = useDayMarkStore((s) => s.projectTypes);
  const reminders = useDayMarkStore((s) => s.reminders);

  const initialParts = selectedDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initialParts[0] || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState((initialParts[1] || new Date().getMonth() + 1) - 1);
  const [direction, setDirection] = useState<1 | -1>(1);

  const todayStr = useMemo(() => {
    const d = new Date();
    return formatYMD(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const entryMap = useMemo(() => {
    const map = new Map<string, { dots: string[]; hasPending: boolean }>();
    const projectTypeColor = new Map<string, string>();
    projects.forEach((p) => {
      const pt = projectTypes.find((t) => t.id === p.typeId);
      if (pt) projectTypeColor.set(p.id, pt.color);
    });

    diaryEntries.forEach((entry) => {
      const dots = new Set<string>();
      entry.projectLogs.forEach((log) => {
        if (!log.noProgress && (log.accomplished.trim() || log.blockers.trim())) {
          dots.add(projectTypeColor.get(log.projectId) || '#143663');
        }
      });
      entry.tasks.forEach((t) => {
        if (t.projectId && projectTypeColor.has(t.projectId)) {
          dots.add(projectTypeColor.get(t.projectId)!);
        }
      });
      if (dots.size === 0 && (entry.generalNote.trim() || entry.tasks.length > 0)) {
        dots.add('#C9A46A');
      }
      const hasPending = entry.tasks.some((t) => t.status === 'Pending');
      map.set(entry.date, { dots: Array.from(dots).slice(0, 4), hasPending });
    });
    return map;
  }, [diaryEntries, projects, projectTypes]);

  const reminderDates = useMemo(() => {
    const set = new Set<string>();
    reminders.forEach((r) => {
      if (r.active && r.dueAt) {
        set.add(r.dueAt.slice(0, 10));
      }
    });
    return set;
  }, [reminders]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; ymd?: string }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, ymd: formatYMD(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    setDirection(delta >= 0 ? 1 : -1);
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const monthKey = `${viewYear}-${viewMonth}`;

  return (
    <div className="rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper-alt)]/70 p-3.5 overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.h3
            key={monthKey}
            initial={{ opacity: 0, y: direction * 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -direction * 8 }}
            transition={{ duration: 0.18 }}
            className="text-base font-semibold text-[var(--dm-ink)]"
          >
            {monthLabel}
          </motion.h3>
        </AnimatePresence>

        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              const now = new Date();
              const currentTotal = viewYear * 12 + viewMonth;
              const targetTotal = now.getFullYear() * 12 + now.getMonth();
              setDirection(targetTotal >= currentTotal ? 1 : -1);
              setViewYear(now.getFullYear());
              setViewMonth(now.getMonth());
              setSelectedDate(todayStr);
            }}
            className="px-2 py-1 text-[11px] font-medium rounded-md border border-[var(--dm-border)] hover:border-[#C9A46A] text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] cursor-pointer transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => shiftMonth(-1)}
            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-[var(--dm-ink-muted)] cursor-pointer transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => shiftMonth(1)}
            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-[var(--dm-ink-muted)] cursor-pointer transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-[10px] font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)] py-1"
          >
            {wd}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={monthKey}
          initial={{ opacity: 0, x: direction * 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -direction * 28 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-7 gap-1"
        >
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.ymd) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }
            const isSelected = cell.ymd === selectedDate;
            const isToday = cell.ymd === todayStr;
            const info = entryMap.get(cell.ymd);
            const hasReminder = reminderDates.has(cell.ymd);

            return (
              <button
                key={cell.ymd}
                onClick={() => {
                  setSelectedDate(cell.ymd!);
                  setActiveTab('diary');
                }}
                className={`relative h-9 rounded-md flex flex-col items-center justify-center text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#082340] text-white dark:bg-[#143663] dark:text-white shadow-sm font-semibold ring-1 ring-[#C9A46A]/60'
                    : isToday
                      ? 'border border-[#C9A46A] text-[var(--dm-ink)] bg-[#C9A46A]/12'
                      : 'hover:bg-black/5 dark:hover:bg-white/5 text-[var(--dm-ink)]'
                }`}
              >
                <span>{cell.day}</span>
                <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                  {info?.dots.map((color, i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: isSelected ? '#FDE68A' : color }}
                    />
                  ))}
                  {hasReminder && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-rose-500"
                      title="Scheduled reminder"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
