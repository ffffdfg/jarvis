/* ============================================================================
   JARVIS — Pointer plumbing
   Writes raw pointer state into the render bus. Nothing here triggers React.
   ========================================================================== */

import { useEffect } from 'react';
import { frame } from '../core/renderBus';

export function usePointerTracking(): void {
  useEffect(() => {
    frame.px = window.innerWidth / 2;
    frame.py = window.innerHeight / 2;
    frame.sx = frame.px;
    frame.sy = frame.py;

    const onMove = (e: PointerEvent) => {
      frame.px = e.clientX;
      frame.py = e.clientY;
      frame.nx = (e.clientX / window.innerWidth) * 2 - 1;
      frame.ny = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
}

/** Adaptive quality governor: drops the particle budget if FPS sags. */
export function useQualityGovernor(tier: 'ultra' | 'high' | 'balanced' | 'efficient'): void {
  useEffect(() => {
    const base = { ultra: 1, high: 0.78, balanced: 0.52, efficient: 0.3 }[tier];
    frame.quality = base;

    let acc = 0;
    let samples = 0;
    let current = base;

    const id = setInterval(() => {
      acc += frame.fps;
      samples++;
      if (samples < 4) return;
      const avg = acc / samples;
      acc = 0;
      samples = 0;

      // Hysteresis: shed quality quickly, restore it slowly.
      if (avg < 45 && current > 0.22) current = Math.max(0.22, current - 0.14);
      else if (avg > 57 && current < base) current = Math.min(base, current + 0.06);
      frame.quality = current;
    }, 500);

    return () => clearInterval(id);
  }, [tier]);
}
