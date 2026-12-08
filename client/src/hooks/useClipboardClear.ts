import { useCallback, useEffect, useRef, useState } from 'react';
import { useDayMarkStore } from '../store/useDayMarkStore';

export function useClipboardClear(clearDelaySeconds = 30) {
  const addToast = useDayMarkStore((s) => s.addToast);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (intervalRef.current) window.clearInterval(intervalRef.current);
  };

  useEffect(() => () => clearTimers(), []);

  const copySecret = useCallback(
    async (secret: string, label = 'Password') => {
      await navigator.clipboard.writeText(secret);
      clearTimers();
      setSecondsLeft(clearDelaySeconds);
      addToast({
        title: `${label} copied`,
        description: `Clipboard will auto-clear in ${clearDelaySeconds}s.`,
        variant: 'info',
      });

      intervalRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (intervalRef.current) window.clearInterval(intervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      timerRef.current = window.setTimeout(async () => {
        try {
          await navigator.clipboard.writeText('');
        } catch {
          // Document may not be focused
        }
        setSecondsLeft(0);
      }, clearDelaySeconds * 1000);
    },
    [addToast, clearDelaySeconds]
  );

  return { copySecret, secondsLeft };
}
