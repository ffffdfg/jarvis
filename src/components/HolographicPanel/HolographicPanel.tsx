/* ============================================================================
   JARVIS — Holographic panel
   The single surface primitive. Every floating card in the interface is one of
   these, so the projection language stays consistent: corner brackets, a
   scanning header rule, edge glow, and a subtle 3-D tilt toward the cursor.
   ========================================================================== */

import { motion, type HTMLMotionProps } from 'framer-motion';
import { forwardRef, useRef, type ReactNode } from 'react';
import { useJarvisStore } from '../../store/useJarvisStore';
import './panel.css';

export interface PanelProps extends Omit<HTMLMotionProps<'section'>, 'title'> {
  title?: ReactNode;
  /** Small monospace string in the header's right slot. */
  meta?: ReactNode;
  /** Fixed corner brackets. Off for dense inline surfaces. */
  brackets?: boolean;
  /** Pointer-following tilt. Disable inside scroll containers. */
  tilt?: boolean;
  tone?: 'default' | 'alert' | 'success' | 'muted';
  glow?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  /** Panels animate in from a direction, as if projected from that edge. */
  from?: 'left' | 'right' | 'top' | 'bottom' | 'center';
}

const ENTER = {
  left: { x: -28, y: 0 },
  right: { x: 28, y: 0 },
  top: { x: 0, y: -22 },
  bottom: { x: 0, y: 22 },
  center: { x: 0, y: 0 },
};

export const HolographicPanel = forwardRef<HTMLElement, PanelProps>(function HolographicPanel(
  {
    title,
    meta,
    brackets = true,
    tilt = false,
    tone = 'default',
    glow = true,
    children,
    footer,
    from = 'center',
    className = '',
    style,
    ...rest
  },
  ref,
) {
  const innerRef = useRef<HTMLElement | null>(null);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const offset = ENTER[from];

  /* Pointer tilt is written straight to CSS variables — no React state, so a
     mouse move across a panel costs one style write, not a re-render. */
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!tilt || reduced) return;
    const el = innerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--tilt-x', `${(-py * 5).toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${(px * 6).toFixed(2)}deg`);
    el.style.setProperty('--sheen-x', `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--sheen-y', `${((py + 0.5) * 100).toFixed(1)}%`);
  };

  const onLeave = () => {
    const el = innerRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <motion.section
      ref={(node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLElement | null>).current = node;
      }}
      className={`panel ${tilt ? 'panel--tilt' : ''} ${className}`}
      data-tone={tone}
      data-glow={glow ? 'on' : 'off'}
      initial={{ opacity: 0, scale: 0.97, filter: 'blur(8px)', ...offset }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', x: 0, y: 0 }}
      exit={{ opacity: 0, scale: 0.98, filter: 'blur(6px)', ...offset }}
      transition={
        reduced
          ? { duration: 0.14 }
          : { type: 'spring', stiffness: 260, damping: 30, mass: 0.8, filter: { duration: 0.3 } }
      }
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={style}
      {...rest}
    >
      {brackets && (
        <>
          <span className="panel__bracket panel__bracket--tl" aria-hidden="true" />
          <span className="panel__bracket panel__bracket--tr" aria-hidden="true" />
          <span className="panel__bracket panel__bracket--bl" aria-hidden="true" />
          <span className="panel__bracket panel__bracket--br" aria-hidden="true" />
        </>
      )}

      <span className="panel__sheen" aria-hidden="true" />

      {(title || meta) && (
        <header className="panel__head">
          {title && <h2 className="panel__title">{title}</h2>}
          {meta && <span className="panel__meta">{meta}</span>}
          <span className="panel__rule" aria-hidden="true" />
        </header>
      )}

      <div className="panel__body">{children}</div>

      {footer && <footer className="panel__foot">{footer}</footer>}
    </motion.section>
  );
});
