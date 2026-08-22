/* ============================================================================
   JARVIS — Vision
   A simulated camera plate with tracking overlays. Boxes are DOM (so labels
   stay crisp and selectable); the sweep, grid and reticle are CSS.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { vision } from '../../services';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { DetectedObject } from '../../core/types';
import './vision.css';

export function VisionView() {
  const active = useJarvisStore((s) => s.visionActive);
  const setActive = useJarvisStore((s) => s.setVisionActive);
  const [objects, setObjects] = useState<DetectedObject[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  useEffect(() => {
    if (active) vision.start();
    else vision.stop();
    return () => vision.stop();
  }, [active]);

  useEffect(() => vision.subscribe(setObjects), []);

  const analyze = () => {
    setAnalyzing(true);
    setSummary(null);
    void vision.analyze().then((r) => {
      setSummary(r.summary);
      setAnalyzing(false);
    });
  };

  const top = objects.reduce<DetectedObject | null>(
    (a, b) => (!a || b.confidence > a.confidence ? b : a),
    null,
  );

  return (
    <div className="visview">
      <div className="visview__frame" data-active={active}>
        {/* Simulated camera plate */}
        <div className="visview__plate">
          <img src="/vision/feed-desk.jpg" alt="" className="visview__feed" />
          <div className="visview__plate-tint" />
        </div>

        {/* Overlays */}
        <div className="visview__grid" aria-hidden="true" />
        <div className="visview__crosshair" aria-hidden="true">
          <span />
          <span />
        </div>
        {active && <div className="visview__sweep" aria-hidden="true" />}

        {/* Detection boxes */}
        <AnimatePresence>
          {active &&
            objects.map((o) => (
              <motion.button
                key={o.id}
                className="visview__box"
                data-focused={focused === o.id}
                data-target={`${o.label} detection`}
                style={{
                  left: `${(o.box.x + o.drift.x) * 100}%`,
                  top: `${(o.box.y + o.drift.y) * 100}%`,
                  width: `${o.box.w * 100}%`,
                  height: `${o.box.h * 100}%`,
                }}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                onPointerEnter={() => setFocused(o.id)}
                onPointerLeave={() => setFocused(null)}
                onClick={() => setFocused(o.id)}
                aria-label={`${o.label}, ${(o.confidence * 100).toFixed(0)} percent confidence`}
              >
                <span className="visview__box-corner visview__box-corner--tl" />
                <span className="visview__box-corner visview__box-corner--tr" />
                <span className="visview__box-corner visview__box-corner--bl" />
                <span className="visview__box-corner visview__box-corner--br" />
                <span className="visview__box-tag">
                  <span className="visview__box-label">{o.label}</span>
                  <span className="visview__box-conf">{(o.confidence * 100).toFixed(0)}%</span>
                </span>
              </motion.button>
            ))}
        </AnimatePresence>

        {/* Frame chrome */}
        <div className="visview__chrome">
          <span className="visview__rec" data-on={active}>
            <span className="visview__rec-dot" />
            {active ? 'LIVE' : 'STANDBY'}
          </span>
          <span className="hud-value">CAM-01 · 1920×1080 · 30 FPS</span>
        </div>
        <div className="visview__chrome visview__chrome--bottom">
          <span className="hud-value">EXP 1/60 · ISO 800 · ƒ1.8</span>
          <span className="hud-value">{objects.length} TRACKED</span>
        </div>

        {!active && (
          <div className="visview__offline">
            <span className="visview__offline-text">Vision standby</span>
            <button className="visview__engage" onClick={() => setActive(true)} data-target="Engage vision">
              Engage
            </button>
          </div>
        )}
      </div>

      <HolographicPanel className="visview__panel" title="Vision" meta={active ? 'ACTIVE' : 'STANDBY'} from="right">
        <div className="visview__stats">
          <div className="visview__stat">
            <span className="hud-label">Objects</span>
            <span className="visview__stat-value">{objects.length}</span>
          </div>
          <div className="visview__stat">
            <span className="hud-label">Top</span>
            <span className="visview__stat-value">{top ? `${(top.confidence * 100).toFixed(0)}%` : '—'}</span>
          </div>
        </div>

        <ul className="visview__list">
          <AnimatePresence>
            {objects.map((o) => (
              <motion.li
                key={o.id}
                data-focused={focused === o.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.22 }}
                onPointerEnter={() => setFocused(o.id)}
                onPointerLeave={() => setFocused(null)}
              >
                <span className="visview__list-label">{o.label}</span>
                <span className="visview__list-bar">
                  <span style={{ width: `${o.confidence * 100}%` }} />
                </span>
                <span className="visview__list-conf">{(o.confidence * 100).toFixed(0)}</span>
              </motion.li>
            ))}
          </AnimatePresence>
          {objects.length === 0 && <li className="visview__list-empty">No detections</li>}
        </ul>

        <button
          className="visview__analyze"
          onClick={analyze}
          disabled={!active || analyzing}
          data-target="Analyze scene"
        >
          {analyzing ? 'Analysing…' : 'Analyse scene'}
        </button>

        <AnimatePresence>
          {summary && (
            <motion.p
              className="visview__summary"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.26 }}
            >
              {summary}
            </motion.p>
          )}
        </AnimatePresence>
      </HolographicPanel>
    </div>
  );
}
