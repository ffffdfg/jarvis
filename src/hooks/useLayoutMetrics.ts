/* ============================================================================
   JARVIS — Composition metrics
   One source of truth for the spatial layout, shared by JS and CSS.

   The orb is the anchor of the composition, so everything else is derived from
   it. When a workspace opens, the orb retreats into a compact "presence" berth
   directly under the status bar; the workspace safe area then begins below that
   berth. Publishing the result as CSS custom properties keeps every view in
   agreement without each one re-deriving the arithmetic (and drifting).
   ========================================================================== */

import { useEffect, useState } from 'react';

export interface LayoutMetrics {
  /** Viewport. */
  vw: number;
  vh: number;
  /** Full-size orb diameter, home view. */
  orbSize: number;
  /** Diameter of the orb once it has receded into a workspace. */
  recededSize: number;
  /** Scale factor that takes `orbSize` → `recededSize`. */
  recededScale: number;
  /** Vertical translation (px) applied to the orb in a workspace. */
  recededY: number;
  /** Top of the workspace safe area, in px from the viewport top. */
  wsTop: number;
}

function compute(): LayoutMetrics {
  const vw = typeof window === 'undefined' ? 1920 : window.innerWidth;
  const vh = typeof window === 'undefined' ? 1080 : window.innerHeight;
  const min = Math.min(vw, vh);

  const hudInset = Math.min(Math.max(18, vw * 0.022), 44);
  // Status bar occupies the identity block plus its breathing room.
  const statusBottom = hudInset + 56;

  const orbSize = Math.round(Math.min(min * 0.46, 520));

  // The receded orb is a fixed-ish presence: large enough to read as the same
  // object, small enough to leave the workspace its full height.
  const recededSize = Math.round(Math.min(Math.max(96, min * 0.115), 150));
  const recededScale = recededSize / orbSize;

  const gap = 14;
  // Place the berth centre just below the status bar.
  const centreY = statusBottom + gap + recededSize / 2;
  const recededY = Math.round(centreY - vh / 2);

  // Workspace content clears the berth, plus room for the orb's soft halo.
  const wsTop = Math.round(centreY + recededSize / 2 + gap + 10);

  return { vw, vh, orbSize, recededSize, recededScale, recededY, wsTop };
}

export function useLayoutMetrics(): LayoutMetrics {
  const [m, setM] = useState<LayoutMetrics>(compute);

  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setM(compute()));
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Publish to CSS so views can lay out against the same numbers.
  useEffect(() => {
    const el = document.documentElement;
    el.style.setProperty('--ws-top', `${m.wsTop}px`);
    el.style.setProperty('--orb-size', `${m.orbSize}px`);
    el.style.setProperty('--orb-receded', `${m.recededSize}px`);
  }, [m]);

  return m;
}
