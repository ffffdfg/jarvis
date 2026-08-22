/* ============================================================================
   JARVIS — Virtual reticle
   A spatial cursor: glowing core, targeting ring, trail, and a lock state when
   it lands on an interactive element. Driven entirely from the rAF loop and
   written via transforms — the component itself renders about once a second.
   ========================================================================== */

import { useEffect, useRef, useState } from 'react';
import { frame, onFrame } from '../../core/renderBus';
import { useJarvisStore } from '../../store/useJarvisStore';
import './cursor.css';

const TRAIL = 6;

export function GestureCursor() {
  const enabled = useJarvisStore((s) => s.settings.reticle);
  const gestureMode = useJarvisStore((s) => s.gestureMode);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);

  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<Array<HTMLDivElement | null>>([]);
  const labelRef = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);

  /* Hide the OS pointer only while the reticle is on. */
  useEffect(() => {
    document.body.dataset.reticle = enabled ? 'on' : 'off';
    return () => {
      delete document.body.dataset.reticle;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;

    // Trail history buffer.
    const hist: Array<{ x: number; y: number }> = Array.from({ length: TRAIL }, () => ({
      x: frame.sx,
      y: frame.sy,
    }));

    let lastTarget: string | null = null;
    let sinceHit = 0;

    const off = onFrame((f) => {
      // Core follows the raw pointer for zero perceived latency; the ring lags
      // slightly, which is what sells it as a physical instrument.
      root.style.transform = `translate3d(${f.px}px, ${f.py}px, 0)`;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${f.sx - f.px}px, ${f.sy - f.py}px, 0) rotate(${f.t * 40}deg)`;
      }

      if (!reduced) {
        // Shift history and paint the trail in local space.
        for (let i = hist.length - 1; i > 0; i--) {
          hist[i].x = hist[i - 1].x;
          hist[i].y = hist[i - 1].y;
        }
        hist[0].x = f.sx;
        hist[0].y = f.sy;
        for (let i = 0; i < TRAIL; i++) {
          const el = trailRefs.current[i];
          if (!el) continue;
          const p = hist[i];
          const k = 1 - i / TRAIL;
          el.style.transform = `translate3d(${p.x - f.px}px, ${p.y - f.py}px, 0) scale(${k})`;
          el.style.opacity = String(k * 0.32 * Math.min(1, f.pv / 260));
        }
      }

      // Hit-testing at ~12 Hz — elementFromPoint is not free.
      sinceHit += f.dt;
      if (sinceHit > 0.08) {
        sinceHit = 0;
        // Guarded: elementFromPoint is absent in some non-browser runtimes.
        const el =
          typeof document.elementFromPoint === 'function'
            ? (document.elementFromPoint(f.px, f.py) as HTMLElement | null)
            : null;
        const hit = el?.closest<HTMLElement>('[data-target]') ?? null;
        const label = hit?.dataset.target || null;
        if (label !== lastTarget) {
          lastTarget = label;
          setTarget(label);
          root.dataset.locked = label ? 'true' : 'false';
        }
      }
    });

    const down = () => setPressed(true);
    const up = () => setPressed(false);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);

    return () => {
      off();
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, [enabled, reduced]);

  if (!enabled) return null;

  return (
    <div
      ref={rootRef}
      className="reticle"
      data-gesture={gestureMode ? 'on' : 'off'}
      data-pressed={pressed ? 'true' : 'false'}
      aria-hidden="true"
    >
      {!reduced &&
        Array.from({ length: TRAIL }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            className="reticle__trail"
          />
        ))}

      <div ref={ringRef} className="reticle__ring">
        <svg viewBox="0 0 64 64" width="64" height="64">
          <circle
            cx="32"
            cy="32"
            r="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="14 8 4 8"
            opacity="0.75"
          />
          <circle
            cx="32"
            cy="32"
            r="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="2 10"
            opacity="0.5"
          />
        </svg>
      </div>

      {/* Crosshair ticks — appear only on lock. */}
      <div className="reticle__cross">
        <span className="reticle__tick reticle__tick--n" />
        <span className="reticle__tick reticle__tick--s" />
        <span className="reticle__tick reticle__tick--e" />
        <span className="reticle__tick reticle__tick--w" />
      </div>

      <div className="reticle__core" />
      <div className="reticle__pulse" />

      <div ref={labelRef} className="reticle__label">
        <span className="reticle__label-text">{target ? 'Target acquired' : ''}</span>
        {target && <span className="reticle__label-sub">{target}</span>}
      </div>
    </div>
  );
}
