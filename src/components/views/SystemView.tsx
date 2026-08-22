/* ============================================================================
   JARVIS — System control
   Floating cards, not a settings list. Sliders are drag-and-keyboard operable
   and report their value continuously.
   ========================================================================== */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { impulse } from '../../core/renderBus';
import { system } from '../../services';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { SystemSlider, SystemToggle, Telemetry } from '../../core/types';
import './system.css';

/* ---- Slider ---------------------------------------------------------------
   Pointer capture + keyboard, with a proper ARIA slider role.              */
function Slider({
  s,
  onChange,
}: {
  s: SystemSlider;
  onChange: (id: string, v: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const setFromEvent = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    onChange(s.id, (clientX - r.left) / r.width);
  };

  return (
    <div className="sys-slider">
      <div className="sys-slider__head">
        <span className="sys-slider__label">{s.label}</span>
        <span className="hud-value">{Math.round(s.value * 100)}%</span>
      </div>
      <div
        ref={trackRef}
        className="sys-slider__track"
        data-dragging={dragging}
        data-target={`${s.label} slider`}
        role="slider"
        tabIndex={0}
        aria-label={s.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s.value * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          setFromEvent(e.clientX);
          impulse(0.3);
        }}
        onPointerMove={(e) => {
          if (dragging) setFromEvent(e.clientX);
        }}
        onPointerUp={(e) => {
          e.currentTarget.releasePointerCapture(e.pointerId);
          setDragging(false);
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 0.1 : 0.02;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation();
            onChange(s.id, s.value + step);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            onChange(s.id, s.value - step);
          } else if (e.key === 'Home') {
            onChange(s.id, 0);
          } else if (e.key === 'End') {
            onChange(s.id, 1);
          }
        }}
      >
        <span className="sys-slider__fill" style={{ width: `${s.value * 100}%` }} />
        <span className="sys-slider__knob" style={{ left: `${s.value * 100}%` }}>
          <span className="sys-slider__knob-glow" />
        </span>
        {/* Graduation marks */}
        <span className="sys-slider__ticks" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => (
            <i key={i} data-major={i % 5 === 0} />
          ))}
        </span>
      </div>
    </div>
  );
}

/* ---- Toggle --------------------------------------------------------------- */
function Toggle({ t, onToggle }: { t: SystemToggle; onToggle: (id: string, v: boolean) => void }) {
  return (
    <button
      className="sys-toggle"
      data-on={t.value}
      data-target={`${t.label} toggle`}
      role="switch"
      aria-checked={t.value}
      aria-label={t.label}
      onClick={() => {
        onToggle(t.id, !t.value);
        impulse(0.4);
      }}
    >
      <span className="sys-toggle__body">
        <span className="sys-toggle__label">{t.label}</span>
        <span className="sys-toggle__detail">{t.detail}</span>
      </span>
      <span className="sys-toggle__switch">
        <span className="sys-toggle__thumb" />
      </span>
    </button>
  );
}

const CATEGORIES = [
  { id: 'applications', label: 'Applications', value: '14 running' },
  { id: 'files', label: 'Files', value: '2.1 TB free' },
  { id: 'windows', label: 'Windows', value: '6 open' },
  { id: 'media', label: 'Media', value: 'Playing' },
  { id: 'power', label: 'Power', value: 'AC · 100%' },
  { id: 'network', label: 'Network', value: '1.2 Gb/s' },
];

export function SystemView() {
  const [toggles, setToggles] = useState<SystemToggle[]>(() => system.getToggles());
  const [sliders, setSliders] = useState<SystemSlider[]>(() => system.getSliders());
  const [tel, setTel] = useState<Telemetry | null>(null);
  const [diag, setDiag] = useState<{ label: string; value: string; ok: boolean }[] | null>(null);
  const scanning = useJarvisStore((s) => s.scanning);
  const setScanning = useJarvisStore((s) => s.setScanning);

  useEffect(() => system.subscribeTelemetry(setTel), []);

  const runDiagnostic = () => {
    setScanning(true);
    setDiag(null);
    void system.runDiagnostic().then((rows) => {
      setDiag(rows);
      setScanning(false);
    });
  };

  return (
    <div className="sysview">
      <HolographicPanel
        className="sysview__panel sysview__panel--controls"
        title="System Control"
        meta="DIRECT ACCESS"
        from="left"
        tilt
      >
        <div className="sysview__sliders">
          {sliders.map((s) => (
            <Slider
              key={s.id}
              s={s}
              onChange={(id, v) => setSliders(system.setSlider(id, v))}
            />
          ))}
        </div>
      </HolographicPanel>

      <HolographicPanel
        className="sysview__panel sysview__panel--toggles"
        title="Connectivity"
        meta={tel ? `${tel.latencyMs.toFixed(0)} MS` : '—'}
        from="right"
        tilt
      >
        <div className="sysview__toggles">
          {toggles.map((t) => (
            <Toggle key={t.id} t={t} onToggle={(id, v) => setToggles(system.setToggle(id, v))} />
          ))}
        </div>
      </HolographicPanel>

      <HolographicPanel
        className="sysview__panel sysview__panel--cats"
        title="Categories"
        meta="MOCK"
        from="bottom"
      >
        <div className="sysview__cats">
          {CATEGORIES.map((c, i) => (
            <motion.button
              key={c.id}
              className="sysview__cat"
              data-target={c.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.035, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => impulse(0.4)}
            >
              <span className="sysview__cat-label">{c.label}</span>
              <span className="sysview__cat-value">{c.value}</span>
            </motion.button>
          ))}
        </div>
      </HolographicPanel>

      <HolographicPanel
        className="sysview__panel sysview__panel--diag"
        title="Diagnostics"
        meta={scanning ? 'SCANNING' : diag ? 'COMPLETE' : 'IDLE'}
        from="bottom"
        tone={diag?.some((d) => !d.ok) ? 'alert' : 'default'}
      >
        {!diag && !scanning && (
          <button className="sysview__run" onClick={runDiagnostic} data-target="Run diagnostic">
            Run full diagnostic
          </button>
        )}
        {scanning && (
          <div className="sysview__scanning">
            <span className="sysview__scanbar" />
            <span className="hud-value">Sweeping subsystems…</span>
          </div>
        )}
        {diag && (
          <ul className="sysview__diag">
            {diag.map((d, i) => (
              <motion.li
                key={d.label}
                data-ok={d.ok}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05, duration: 0.26 }}
              >
                <span className="sysview__diag-led" />
                <span className="sysview__diag-label">{d.label}</span>
                <span className="sysview__diag-value">{d.value}</span>
              </motion.li>
            ))}
          </ul>
        )}
      </HolographicPanel>
    </div>
  );
}
