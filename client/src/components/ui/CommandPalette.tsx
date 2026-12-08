import { useEffect, useMemo, useState } from 'react';
import { Calendar, FolderKanban, KeyRound, Search, BookOpen, Copy } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import { useClipboardClear } from '../../hooks/useClipboardClear';

export function CommandPalette() {
  const open = useDayMarkStore((s) => s.commandPaletteOpen);
  const setOpen = useDayMarkStore((s) => s.setCommandPaletteOpen);
  const setActiveTab = useDayMarkStore((s) => s.setActiveTab);
  const setSelectedDate = useDayMarkStore((s) => s.setSelectedDate);
  const projects = useDayMarkStore((s) => s.projects);
  const diaryEntries = useDayMarkStore((s) => s.diaryEntries);
  const vaultCredentials = useDayMarkStore((s) => s.vaultCredentials);
  const { copySecret } = useClipboardClear(30);

  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const isDateLike = /^\d{4}-\d{2}-\d{2}$/.test(q);

    const matchedProjects = projects
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
      .slice(0, 5);

    const matchedCreds = vaultCredentials
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q) ||
          c.urlOrHost.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchedDiary = diaryEntries
      .filter(
        (d) =>
          !q ||
          d.date.includes(q) ||
          d.generalNote.toLowerCase().includes(q) ||
          d.tasks.some(
            (t) =>
              t.title.toLowerCase().includes(q) ||
              (t.comment && t.comment.toLowerCase().includes(q))
          )
      )
      .slice(0, 5);

    return { isDateLike, matchedProjects, matchedCreds, matchedDiary };
  }, [query, projects, vaultCredentials, diaryEntries]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--dm-border)]">
          <Search className="w-4 h-4 text-[#C9A46A]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to date (YYYY-MM-DD), search diary, projects, or copy a password..."
            className="flex-1 bg-transparent text-sm text-[var(--dm-ink)] placeholder:text-[var(--dm-ink-muted)] focus:outline-none"
          />
          <kbd className="text-[10px] font-mono-code px-1.5 py-0.5 rounded border border-[var(--dm-border)] text-[var(--dm-ink-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {results.isDateLike && (
            <button
              onClick={() => {
                setSelectedDate(query.trim());
                setActiveTab('diary');
                setOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#C9A46A]/15 text-left cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#C9A46A]" />
              <span className="text-sm font-medium">Jump to Diary Date: {query.trim()}</span>
            </button>
          )}

          {results.matchedDiary.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Diary Entries
              </p>
              {results.matchedDiary.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelectedDate(d.date);
                    setActiveTab('diary');
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="text-sm font-medium">{d.date}</span>
                    <span className="text-xs text-[var(--dm-ink-muted)] truncate">
                      {d.generalNote || `${d.tasks.length} tasks`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchedProjects.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Projects
              </p>
              {results.matchedProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setActiveTab('projects');
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderKanban className="w-4 h-4 text-[#143663] dark:text-[#C9A46A] shrink-0" />
                    <span className="text-sm font-medium">{p.name}</span>
                    <span className="text-xs text-[var(--dm-ink-muted)]">{p.status}</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchedCreds.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Vault Passwords (Quick Copy)
              </p>
              {results.matchedCreds.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <button
                    onClick={() => {
                      setActiveTab('vault');
                      setOpen(false);
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#C9A46A] shrink-0" />
                    <span className="text-sm font-medium truncate">{c.title}</span>
                    <span className="text-xs text-[var(--dm-ink-muted)] truncate">
                      {c.username}
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      void copySecret(c.password, c.title);
                      setOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#C9A46A]/20 text-[#9c7438] dark:text-[#d4b078] hover:bg-[#C9A46A]/30 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
              ))}
            </div>
          )}

          {!results.isDateLike &&
            results.matchedDiary.length === 0 &&
            results.matchedProjects.length === 0 &&
            results.matchedCreds.length === 0 && (
              <p className="text-center py-8 text-sm text-[var(--dm-ink-muted)]">
                No matching entries found.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
