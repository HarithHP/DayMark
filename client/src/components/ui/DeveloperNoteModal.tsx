import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, MailOpen, Sparkles, X } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import { Button } from './Primitives';

const LETTER_PARAGRAPHS = [
  'Hi everyone,',
  'This application is created by Harith Hadaragama.',
  'DayMark is completely free and is not for commercial use. I built this quiet, private space for you—so you can keep your thoughts safe, organize your projects, and make each day a little bit more organized.',
  'Everything you write here stays right on your own machine, encrypted and yours alone. Wishing you calm, focus, and meaningful days ahead.',
];

export function DeveloperNoteModal() {
  const open = useDayMarkStore((s) => s.developerNoteOpen);
  const setOpen = useDayMarkStore((s) => s.setDeveloperNoteOpen);
  const [stage, setStage] = useState<'sealed' | 'opening' | 'letter'>('sealed');
  const [textLoading, setTextLoading] = useState(true);

  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        setStage('sealed');
        setTextLoading(true);
      }, 250);
      return () => clearTimeout(t);
    }
  }, [open]);

  const handleOpenEnvelope = () => {
    if (stage !== 'sealed') return;
    setStage('opening');
    setTimeout(() => {
      setStage('letter');
      setTextLoading(true);
      setTimeout(() => setTextLoading(false), 550);
    }, 650);
  };

  const handleClose = () => {
    localStorage.setItem('daymark_seen_dev_note', '1');
    setOpen(false);
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          onClick={handleClose}
        >
          <div
            className="relative w-full max-w-lg [perspective:1400px]"
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatePresence mode="wait">
              {stage !== 'letter' ? (
                /* STAGE 1 & 2: SEALED -> OPENING ENVELOPE */
                <motion.div
                  key="envelope"
                  initial={{ scale: 0.9, y: 24, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.94, y: -16, opacity: 0 }}
                  whileHover={stage === 'sealed' ? { y: -4, scale: 1.015 } : undefined}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  onClick={handleOpenEnvelope}
                  className="relative mx-auto w-full max-w-md h-64 rounded-lg border border-[#C9A46A]/60 bg-[#f6efe2] dark:bg-[#141d31] shadow-2xl cursor-pointer overflow-visible select-none"
                >
                  {/* Letter Sheet Peeking & Sliding Out during 'opening' */}
                  <motion.div
                    initial={{ y: 12, opacity: 0 }}
                    animate={
                      stage === 'opening'
                        ? { y: -46, opacity: 1 }
                        : { y: 12, opacity: 0 }
                    }
                    transition={{ duration: 0.45, delay: 0.18, ease: 'easeOut' }}
                    className="absolute left-5 right-5 top-4 h-44 rounded-t-md bg-[#fffdf8] dark:bg-[#0e1525] border border-[#C9A46A]/40 shadow-md p-4 pointer-events-none z-10"
                  >
                    <div className="h-2 w-24 rounded bg-[#C9A46A]/35 mb-2" />
                    <div className="h-2 w-full rounded bg-black/5 dark:bg-white/10 mb-1.5" />
                    <div className="h-2 w-4/5 rounded bg-black/5 dark:bg-white/10" />
                  </motion.div>

                  {/* Envelope Front Pocket */}
                  <div className="absolute inset-0 rounded-lg overflow-hidden z-20 pointer-events-none">
                    <div
                      className="absolute bottom-0 left-0 right-0 h-36 bg-[#efe4d0] dark:bg-[#19233b] border-t border-[#C9A46A]/35"
                      style={{
                        clipPath: 'polygon(0 28%, 50% 0%, 100% 28%, 100% 100%, 0 100%)',
                      }}
                    />
                    <div className="absolute bottom-5 left-0 right-0 text-center px-6 space-y-0.5">
                      <p className="text-[10px] font-mono-code uppercase tracking-widest text-[#9c7438] dark:text-[#C9A46A]">
                        A Personal Note For You
                      </p>
                      <h3 className="text-base font-semibold text-[#082340] dark:text-white">
                        From Harith Hadaragama
                      </h3>
                      <p className="text-[11px] text-[var(--dm-ink-muted)] pt-0.5">
                        {stage === 'opening'
                          ? 'Opening letter...'
                          : 'Click the envelope to open'}
                      </p>
                    </div>
                  </div>

                  {/* Animated 3D Top Flap */}
                  <motion.div
                    initial={{ rotateX: 0 }}
                    animate={{ rotateX: stage === 'opening' ? -175 : 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: 'top center',
                      clipPath: 'polygon(0 0, 50% 96%, 100% 0)',
                      backfaceVisibility: 'hidden',
                    }}
                    className="absolute top-0 left-0 right-0 h-32 bg-[#e8dac0] dark:bg-[#1d2945] border-b border-[#C9A46A]/50 z-30 pointer-events-none"
                  />

                  {/* Wax Seal */}
                  <motion.div
                    animate={
                      stage === 'opening'
                        ? { scale: 0, opacity: 0 }
                        : { scale: [1, 1.07, 1], opacity: 1 }
                    }
                    transition={
                      stage === 'opening'
                        ? { duration: 0.2 }
                        : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                    }
                    className="absolute top-[74px] left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[#082340] dark:bg-[#143663] border-2 border-[#C9A46A] shadow-lg flex items-center justify-center z-40"
                  >
                    <MailOpen className="w-5 h-5 text-[#C9A46A]" />
                  </motion.div>
                </motion.div>
              ) : (
                /* STAGE 3: AUTHENTIC LETTER STATIONERY UI */
                <motion.div
                  key="letter"
                  initial={{ opacity: 0, y: 36, rotateX: -14, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 16, scale: 0.96 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="relative rounded-lg border border-[#C9A46A]/55 bg-[#fffdf8] dark:bg-[#0f1626] shadow-2xl overflow-hidden"
                >
                  {/* Stationery Top Gold Ribbon & Letterhead */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-[#082340] via-[#C9A46A] to-[#082340]" />

                  <div className="p-6 sm:p-8 relative">
                    {/* Subtle Ruled Paper Lines */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none opacity-35 dark:opacity-15"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(201, 164, 106, 0.22) 32px)',
                      }}
                    />

                    <button
                      onClick={handleClose}
                      className="absolute top-4 right-4 p-1.5 rounded-md text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer z-10"
                      aria-label="Close letter"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    {/* Letterhead */}
                    <div className="relative flex items-center justify-between border-b border-[#C9A46A]/35 pb-3 mb-5 pr-8">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#9c7438] dark:text-[#C9A46A]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Letter from the Creator</span>
                      </div>
                      <span className="text-[11px] font-mono-code text-[var(--dm-ink-muted)]">
                        {todayFormatted}
                      </span>
                    </div>

                    {/* Text Loading Shimmer -> Animated Paragraph Reveal */}
                    {textLoading ? (
                      <div className="relative space-y-3 py-2">
                        <div className="h-4 w-28 rounded skeleton-shimmer" />
                        <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                        <div className="h-4 w-full rounded skeleton-shimmer" />
                        <div className="h-4 w-11/12 rounded skeleton-shimmer" />
                        <div className="h-4 w-5/6 rounded skeleton-shimmer" />
                        <div className="h-4 w-2/3 rounded skeleton-shimmer" />
                      </div>
                    ) : (
                      <div className="relative space-y-3.5 text-sm leading-relaxed text-[var(--dm-ink)]">
                        {LETTER_PARAGRAPHS.map((para, idx) => (
                          <motion.p
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.4,
                              delay: idx * 0.16,
                              ease: 'easeOut',
                            }}
                            className={
                              idx === 0
                                ? 'font-semibold text-base text-[#082340] dark:text-white'
                                : idx === 1
                                  ? 'font-medium text-[#082340] dark:text-[#C9A46A]'
                                  : idx === LETTER_PARAGRAPHS.length - 1
                                    ? 'text-[var(--dm-ink-muted)]'
                                    : ''
                            }
                          >
                            {para}
                          </motion.p>
                        ))}
                      </div>
                    )}

                    {/* Signature Footer */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: textLoading ? 0 : 1 }}
                      transition={{ duration: 0.4, delay: 0.65 }}
                      className="relative mt-7 pt-4 border-t border-[#C9A46A]/35 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#082340] dark:text-white">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                          <span>Harith Hadaragama</span>
                        </div>
                        <p className="text-[11px] text-[var(--dm-ink-muted)]">
                          Creator of DayMark • Free &amp; Non-Commercial
                        </p>
                      </div>
                      <Button variant="gold" size="sm" onClick={handleClose}>
                        Continue to DayMark
                      </Button>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
