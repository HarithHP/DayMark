import { motion } from 'framer-motion';
import {
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckSquare,
  Feather,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';

const FLOATING_MOTIFS = [
  { Icon: BookOpen, top: '7%', left: '5%', size: 42, delay: 0, duration: 8, color: 'navy' },
  { Icon: Feather, top: '14%', right: '7%', size: 36, delay: 1.2, duration: 9, color: 'gold' },
  { Icon: Bookmark, top: '42%', left: '3%', size: 32, delay: 0.6, duration: 7.5, color: 'gold' },
  { Icon: CalendarDays, bottom: '18%', left: '6%', size: 38, delay: 1.8, duration: 10, color: 'navy' },
  { Icon: CheckSquare, bottom: '10%', right: '8%', size: 34, delay: 0.9, duration: 8.5, color: 'navy' },
  { Icon: FileText, top: '62%', right: '4%', size: 36, delay: 2.1, duration: 9.5, color: 'gold' },
  { Icon: Clock, top: '26%', left: '14%', size: 28, delay: 1.4, duration: 11, color: 'navy' },
  { Icon: Sparkles, bottom: '28%', right: '15%', size: 28, delay: 0.4, duration: 7, color: 'gold' },
] as const;

export function AnimatedBackground() {
  const theme = useDayMarkStore((s) => s.theme);
  const isDark = theme === 'dark';

  return (
    <div
      aria-hidden="true"
      className="no-print fixed inset-0 z-0 overflow-hidden pointer-events-none select-none transition-colors duration-300"
      style={{ background: 'var(--dm-desk)' }}
    >
      {/* Subtle Ruled Diary Notebook Lines */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isDark
            ? 'repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(201, 164, 106, 0.055) 36px)'
            : 'repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(8, 35, 64, 0.045) 36px)',
        }}
      />

      {/* Classic Diary Left Margin Red/Gold Line */}
      <div
        className="absolute top-0 bottom-0 left-12 sm:left-20 w-[1px]"
        style={{
          background: isDark
            ? 'rgba(201, 164, 106, 0.16)'
            : 'rgba(201, 164, 106, 0.35)',
        }}
      />

      {/* Ambient Drifting Dark-Blue & Warm-Gold Glows */}
      <motion.div
        animate={{
          x: [0, 48, -24, 0],
          y: [0, -32, 28, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-24 w-[520px] h-[520px] rounded-full blur-[95px]"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(20, 54, 99, 0.55) 0%, rgba(8, 35, 64, 0) 72%)'
            : 'radial-gradient(circle, rgba(8, 35, 64, 0.14) 0%, rgba(8, 35, 64, 0) 72%)',
        }}
      />

      <motion.div
        animate={{
          x: [0, -44, 30, 0],
          y: [0, 38, -24, 0],
          scale: [1, 0.95, 1.08, 1],
        }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-28 -right-24 w-[540px] h-[540px] rounded-full blur-[100px]"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(201, 164, 106, 0.22) 0%, rgba(201, 164, 106, 0) 72%)'
            : 'radial-gradient(circle, rgba(201, 164, 106, 0.25) 0%, rgba(201, 164, 106, 0) 72%)',
        }}
      />

      {/* Floating Diary, Book & Workload Motifs */}
      {FLOATING_MOTIFS.map((item, idx) => {
        const { Icon, size, delay, duration, color, ...pos } = item;
        const strokeColor =
          color === 'gold'
            ? isDark
              ? 'rgba(212, 176, 120, 0.22)'
              : 'rgba(156, 116, 56, 0.22)'
            : isDark
              ? 'rgba(148, 178, 224, 0.18)'
              : 'rgba(8, 35, 64, 0.14)';

        return (
          <motion.div
            key={idx}
            style={{ ...pos, color: strokeColor }}
            animate={{
              y: [0, -14, 0],
              rotate: [-4, 4, -4],
              opacity: [0.75, 1, 0.75],
            }}
            transition={{
              duration,
              delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute"
          >
            <Icon size={size} strokeWidth={1.35} />
          </motion.div>
        );
      })}
    </div>
  );
}
