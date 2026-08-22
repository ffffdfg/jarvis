/* ============================================================================
   JARVIS — Theme sync
   Mirrors settings onto the document element so CSS can react without prop
   drilling, and respects the OS reduced-motion preference on first load.
   ========================================================================== */

import { useEffect } from 'react';
import { useJarvisStore } from '../store/useJarvisStore';

export function useThemeSync(): void {
  const { accent, reducedMotion, highContrast, density } = useJarvisStore((s) => s.settings);
  const setSetting = useJarvisStore((s) => s.set);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset.accent = accent;
    el.dataset.motion = reducedMotion ? 'reduced' : 'full';
    el.dataset.contrast = highContrast ? 'high' : 'normal';
    el.dataset.density = density;
  }, [accent, reducedMotion, highContrast, density]);

  // Adopt the OS preference once, at startup, unless the user already chose.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches && !localStorage.getItem('jarvis.settings')) {
      setSetting('reducedMotion', true);
    }
  }, [setSetting]);
}
