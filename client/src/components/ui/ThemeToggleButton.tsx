import React from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';

export function ThemeToggleButton({ className = '' }: { className?: string }) {
  const theme = useDayMarkStore((s) => s.theme);
  const toggleTheme = useDayMarkStore((s) => s.toggleTheme);

  const handleAnimatedThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition) {
      toggleTheme();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      toggleTheme();
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 480,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});
  };

  return (
    <button
      type="button"
      onClick={handleAnimatedThemeToggle}
      className={`p-2 rounded-lg border border-[var(--dm-border)] bg-[var(--dm-glass)] backdrop-blur-md text-[var(--dm-ink)] hover:border-[#C9A46A]/60 transition-all cursor-pointer overflow-hidden ${className}`}
      title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
      aria-label="Toggle theme"
    >
      <motion.div
        key={theme}
        initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.25 }}
      >
        {theme === 'light' ? (
          <Moon className="w-4 h-4 text-[#082340]" />
        ) : (
          <Sun className="w-4 h-4 text-[#C9A46A]" />
        )}
      </motion.div>
    </button>
  );
}
