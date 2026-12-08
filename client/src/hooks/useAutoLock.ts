import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { useDayMarkStore } from '../store/useDayMarkStore';

export function useAutoLock(unlocked: boolean) {
  const lockVault = useDayMarkStore((s) => s.lockVault);
  const addToast = useDayMarkStore((s) => s.addToast);
  const autoLockMinutes = useDayMarkStore((s) => s.profile?.autoLockMinutes ?? 10);
  const [remainingSeconds, setRemainingSeconds] = useState(autoLockMinutes * 60);
  const lastActivityRef = useRef(Date.now());
  const lastHeartbeatRef = useRef(0);

  useEffect(() => {
    if (!unlocked) return;

    lastActivityRef.current = Date.now();
    setRemainingSeconds(autoLockMinutes * 60);

    const markActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastHeartbeatRef.current > 25_000) {
        lastHeartbeatRef.current = now;
        api.heartbeat().catch(() => {});
      }
    };

    const events = ['mousemove', 'keydown', 'mousedown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));

    const timer = setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      const left = Math.max(0, autoLockMinutes * 60 - elapsedSec);
      setRemainingSeconds(left);
      if (left <= 0) {
        addToast({
          title: 'Vault Auto-Locked',
          description: 'Session locked due to inactivity and encryption keys scrubbed from RAM.',
          variant: 'warning',
        });
        void lockVault();
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      clearInterval(timer);
    };
  }, [unlocked, autoLockMinutes, lockVault, addToast]);

  return remainingSeconds;
}
