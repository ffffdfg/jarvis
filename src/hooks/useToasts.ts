import { useCallback, useEffect, useState } from 'react';
import { sfx, setSfxEnabled } from '../lib/sfx';

export interface Toast {
  id: number;
  title: string;
  body?: string;
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { ...t, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3800);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  return { toasts, push, dismiss };
}

/** Keep the audio engine's enabled flag in sync with settings. */
export function useSoundSync(enabled: boolean): void {
  useEffect(() => {
    setSfxEnabled(enabled);
  }, [enabled]);
  useEffect(() => {
    // Warm the AudioContext on first real interaction so blips play instantly.
    const warm = () => sfx.tick();
    window.addEventListener('pointerdown', warm, { once: true });
    return () => window.removeEventListener('pointerdown', warm);
  }, []);
}
