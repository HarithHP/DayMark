import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';

function formatSriLankaDateTime(now: Date) {
  const datePart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Colombo',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);

  const timePart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Colombo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  const ymd = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  return { datePart, timePart, ymd };
}

export function SriLankaClock() {
  const [now, setNow] = useState(() => new Date());
  const setSelectedDate = useDayMarkStore((s) => s.setSelectedDate);
  const setActiveTab = useDayMarkStore((s) => s.setActiveTab);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { datePart, timePart, ymd } = formatSriLankaDateTime(now);

  return (
    <button
      type="button"
      onClick={() => {
        setSelectedDate(ymd);
        setActiveTab('diary');
      }}
      title="Sri Lanka Standard Time (Asia/Colombo) — Click to jump to today"
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--dm-border)] bg-[var(--dm-glass)] backdrop-blur-md text-xs text-[var(--dm-ink)] hover:border-[#C9A46A]/60 transition-all cursor-pointer"
    >
      <Clock className="w-3.5 h-3.5 text-[#C9A46A] shrink-0" />
      <span className="hidden sm:inline font-medium">{datePart}</span>
      <span className="hidden sm:inline opacity-40">•</span>
      <span className="font-mono-code text-[11px]">{timePart}</span>
      <span className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--dm-ink-muted)]">
        LKA
      </span>
    </button>
  );
}
