/* ============================================================================
   JARVIS — Radial navigation
   Options bloom around the orb on an arc. Selection works by pointer, by
   keyboard (arrows + enter), and by gesture (point to aim, pinch to select) —
   the same target list, three input paths.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { impulse, onFrame } from '../../core/renderBus';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { ViewId } from '../../core/types';
import './radial.css';

interface Item {
  id: ViewId;
  label: string;
  hint: string;
  icon: React.ReactNode;
}

const ICON = {
  home: (
    <path d="M2 7.2 8 2.4l6 4.8V14H2V7.2Z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
  ),
  system: (
    <>
      <rect x="3" y="3" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <rect x="6" y="6" width="4" height="4" fill="currentColor" opacity="0.7" />
    </>
  ),
  memory: (
    <>
      <circle cx="8" cy="8" r="2" fill="currentColor" />
      <circle cx="3" cy="4.5" r="1.3" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="13" cy="5" r="1.3" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="4" cy="12" r="1.3" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="12" cy="12" r="1.3" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M6.5 7 4 5m5.5 2L12 5.6M6.6 9.3 4.7 11M9.4 9.3 11.3 11" stroke="currentColor" strokeWidth="0.8" />
    </>
  ),
  vision: (
    <>
      <path d="M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </>
  ),
  music: (
    <>
      <path d="M6 11.5V4l7-1.4v7" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="4.4" cy="11.6" r="1.7" fill="currentColor" />
      <circle cx="11.4" cy="10.2" r="1.7" fill="currentColor" />
    </>
  ),
  files: (
    <path d="M2 4.2A1.2 1.2 0 0 1 3.2 3h3l1.4 1.6h5.2A1.2 1.2 0 0 1 14 5.8v6A1.2 1.2 0 0 1 12.8 13H3.2A1.2 1.2 0 0 1 2 11.8V4.2Z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
  ),
  settings: (
    <>
      <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M8 1.6v2M8 12.4v2M14.4 8h-2M3.6 8h-2M12.5 3.5l-1.4 1.4M4.9 11.1l-1.4 1.4M12.5 12.5l-1.4-1.4M4.9 4.9 3.5 3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </>
  ),
};

const ITEMS: Item[] = [
  { id: 'memory', label: 'Memory', hint: 'Knowledge core', icon: ICON.memory },
  { id: 'system', label: 'System', hint: 'Device control', icon: ICON.system },
  { id: 'vision', label: 'Vision', hint: 'Scene analysis', icon: ICON.vision },
  { id: 'settings', label: 'Settings', hint: 'Configuration', icon: ICON.settings },
  { id: 'music', label: 'Music', hint: 'Playback', icon: ICON.music },
  { id: 'files', label: 'Files', hint: 'Working set', icon: ICON.files },
  { id: 'home', label: 'Home', hint: 'Standby', icon: ICON.home },
];

export function RadialMenu() {
  const open = useJarvisStore((s) => s.radialOpen);
  const setRadial = useJarvisStore((s) => s.setRadial);
  const setView = useJarvisStore((s) => s.setView);
  const view = useJarvisStore((s) => s.view);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const gestureMode = useJarvisStore((s) => s.gestureMode);

  const [active, setActive] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);

  const radius = useMemo(() => {
    if (typeof window === 'undefined') return 250;
    return Math.min(Math.min(window.innerWidth, window.innerHeight) * 0.29, 310);
  }, []);

  /* Angular layout: a full ring, starting at the top. */
  const positions = useMemo(
    () =>
      ITEMS.map((_, i) => {
        const a = (i / ITEMS.length) * Math.PI * 2 - Math.PI / 2;
        return { x: Math.cos(a) * radius, y: Math.sin(a) * radius, angle: a };
      }),
    [radius],
  );

  /* Aim with the cursor / virtual hand: nearest item by angle wins. */
  useEffect(() => {
    if (!open) return;
    let acc = 0;
    const off = onFrame((f) => {
      acc += f.dt;
      if (acc < 0.06) return;
      acc = 0;
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const dx = f.sx - cx;
      const dy = f.sy - cy;
      const dist = Math.hypot(dx, dy);
      // Ignore aiming near the centre — no accidental selection.
      if (dist < radius * 0.32) return;
      const a = Math.atan2(dy, dx);
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < positions.length; i++) {
        let d = Math.abs(a - positions[i].angle);
        if (d > Math.PI) d = Math.PI * 2 - d;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      setActive((prev) => (prev === best ? prev : best));
    });
    return off;
  }, [open, positions, radius]);

  /* Keyboard traversal. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setActive((i) => (i + 1) % ITEMS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setActive((i) => (i - 1 + ITEMS.length) % ITEMS.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        select(ITEMS[active].id);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setRadial(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const select = (id: ViewId) => {
    impulse(0.9);
    setView(id);
    setRadial(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="radial"
          ref={hostRef}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="menu"
          aria-label="Spatial navigation"
        >
          {/* Scrim: dismiss on click-away. */}
          <div className="radial__scrim" onClick={() => setRadial(false)} />

          {/* Connective geometry */}
          <svg className="radial__web" viewBox="-400 -400 800 800" aria-hidden="true">
            <circle r={radius} fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 8" opacity="0.3" />
            {positions.map((p, i) => (
              <line
                key={i}
                x1={0}
                y1={0}
                x2={p.x}
                y2={p.y}
                stroke="currentColor"
                strokeWidth={i === active ? 1 : 0.5}
                opacity={i === active ? 0.5 : 0.14}
                style={{ transition: 'opacity 220ms, stroke-width 220ms' }}
              />
            ))}
          </svg>

          {ITEMS.map((item, i) => {
            const p = positions[i];
            const isActive = i === active;
            const isCurrent = item.id === view;
            return (
              <motion.button
                key={item.id}
                className="radial__item"
                data-active={isActive}
                data-current={isCurrent}
                data-target={item.label}
                role="menuitem"
                aria-current={isCurrent}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                animate={{ opacity: 1, x: p.x, y: p.y, scale: 1 }}
                exit={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                transition={
                  reduced
                    ? { duration: 0.12 }
                    : {
                        type: 'spring',
                        stiffness: 340,
                        damping: 26,
                        mass: 0.6,
                        delay: i * 0.028,
                      }
                }
                onClick={() => select(item.id)}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
              >
                <span className="radial__ring" />
                <span className="radial__icon">
                  <svg width="16" height="16" viewBox="0 0 16 16">
                    {item.icon}
                  </svg>
                </span>
                <span className="radial__label">{item.label}</span>
                <span className="radial__hint">{item.hint}</span>
                {isCurrent && <span className="radial__current" />}
              </motion.button>
            );
          })}

          {/* Centre readout */}
          <motion.div
            className="radial__center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <span className="radial__center-label">Navigate</span>
            <span className="radial__center-value">{ITEMS[active].label}</span>
            <span className="radial__center-hint">
              {gestureMode ? 'Pinch to select' : 'Click or press Enter'}
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
