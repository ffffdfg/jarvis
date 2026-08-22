/* ============================================================================
   JARVIS — Hand tracking HUD
   Draws the live 21-point skeleton on a small canvas, plus the current pose,
   confidence and the gesture legend. This is the surface that teaches the
   vocabulary, so it stays legible rather than decorative.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { on } from '../../core/bus';
import { frame, onFrame } from '../../core/renderBus';
import { GESTURE_ACTION, GESTURE_LABEL, gesture } from '../../services';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { GestureId, HandFrame } from '../../core/types';
import './gestureHud.css';

/** MediaPipe-standard bone connections. */
const BONES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

const LEGEND: GestureId[] = [
  'open_palm', 'pinch', 'point', 'swipe_left', 'swipe_right',
  'swipe_up', 'swipe_down', 'two_finger_pinch', 'fist', 'rotate', 'palm_hold',
];

export function GestureHUD() {
  const gestureMode = useJarvisStore((s) => s.gestureMode);
  const lastGesture = useJarvisStore((s) => s.lastGesture);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handRef = useRef<HandFrame | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [conf, setConf] = useState(0);

  useEffect(() => on('gesture:frame', (f) => {
    handRef.current = f;
  }), []);

  /* Skeleton renderer. */
  useEffect(() => {
    if (!gestureMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 132;
    const H = 132;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let confEma = 0;
    let confTick = 0;

    const off = onFrame((f) => {
      const hand = handRef.current;
      ctx.clearRect(0, 0, W, H);
      if (!hand || !hand.tracked) return;

      const style = getComputedStyle(document.documentElement);
      const accent = style.getPropertyValue('--accent').trim().split(/[\s,]+/).join(',');
      const bright = style.getPropertyValue('--accent-bright').trim().split(/[\s,]+/).join(',');

      const pad = 14;
      const sx = (v: number) => pad + v * (W - pad * 2);
      const sy = (v: number) => pad + v * (H - pad * 2);

      // Bones
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(${accent},0.55)`;
      ctx.shadowColor = `rgba(${accent},0.7)`;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      for (const [a, b] of BONES) {
        const p1 = hand.landmarks[a];
        const p2 = hand.landmarks[b];
        if (!p1 || !p2) continue;
        ctx.moveTo(sx(p1.x), sy(p1.y));
        ctx.lineTo(sx(p2.x), sy(p2.y));
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Joints — fingertips brighter.
      const TIPS = new Set([4, 8, 12, 16, 20]);
      for (let i = 0; i < hand.landmarks.length; i++) {
        const p = hand.landmarks[i];
        const tip = TIPS.has(i);
        ctx.fillStyle = tip ? `rgba(${bright},0.95)` : `rgba(${accent},0.7)`;
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), tip ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pinch indicator: a chord between thumb and index tips.
      if (frame.handPinch > 0.01) {
        const t4 = hand.landmarks[4];
        const t8 = hand.landmarks[8];
        ctx.strokeStyle = `rgba(${bright},${0.9 * frame.handPinch})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(sx(t4.x), sy(t4.y));
        ctx.lineTo(sx(t8.x), sy(t8.y));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Smooth continuously, publish to React at 4 Hz.
      confEma += (hand.confidence - confEma) * 0.12;
      confTick += f.dt;
      if (confTick > 0.25) {
        confTick = 0;
        setConf(confEma);
      }
    });

    return off;
  }, [gestureMode]);

  return (
    <AnimatePresence>
      {gestureMode && (
        <motion.aside
          className="ghud"
          initial={{ opacity: 0, x: 24, filter: 'blur(6px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: 24, filter: 'blur(6px)' }}
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          aria-label="Hand control status"
        >
          <div className="ghud__head">
            <span className="ghud__title">Hand Control</span>
            <span className="ghud__live">
              <span className="ghud__dot" />
              Tracking
            </span>
          </div>

          <div className="ghud__stage">
            <canvas ref={canvasRef} className="ghud__canvas" />
            <div className="ghud__grid" aria-hidden="true" />
            <div className="ghud__corner ghud__corner--tl" />
            <div className="ghud__corner ghud__corner--tr" />
            <div className="ghud__corner ghud__corner--bl" />
            <div className="ghud__corner ghud__corner--br" />
          </div>

          <div className="ghud__readout">
            <div className="ghud__row">
              <span className="hud-label">Pose</span>
              <span className="ghud__pose">
                {lastGesture ? GESTURE_LABEL[lastGesture.id as GestureId] : 'Acquiring'}
              </span>
            </div>
            <div className="ghud__row">
              <span className="hud-label">Conf</span>
              <span className="hud-value">{(conf * 100).toFixed(1)}%</span>
            </div>
            <div className="ghud__meter" aria-hidden="true">
              <span style={{ width: `${Math.round(conf * 100)}%` }} />
            </div>
          </div>

          <AnimatePresence>
            {lastGesture && (
              <motion.div
                key={lastGesture.id + lastGesture.at}
                className="ghud__action"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {GESTURE_ACTION[lastGesture.id as GestureId]}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            className="ghud__toggle"
            onClick={() => setExpanded((v) => !v)}
            data-target="Gesture legend"
            aria-expanded={expanded}
          >
            {expanded ? 'Hide vocabulary' : 'Gesture vocabulary'}
            <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
              <path
                d={expanded ? 'M1 5.5L4 2.5L7 5.5' : 'M1 2.5L4 5.5L7 2.5'}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
          </button>

          <AnimatePresence>
            {expanded && (
              <motion.ul
                className="ghud__legend"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              >
                {LEGEND.map((g) => (
                  <li key={g}>
                    <button
                      className="ghud__legend-item"
                      onClick={() => gesture.dispatch(g)}
                      data-target={GESTURE_LABEL[g]}
                      title={`Simulate ${GESTURE_LABEL[g]}`}
                    >
                      <span className="ghud__legend-name">{GESTURE_LABEL[g]}</span>
                      <span className="ghud__legend-act">{GESTURE_ACTION[g]}</span>
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
