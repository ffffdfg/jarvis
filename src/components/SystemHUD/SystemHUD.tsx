/* ============================================================================
   JARVIS — System HUD
   Bottom-left telemetry. Values update on a 900 ms cadence from the service,
   but the sparkline runs off the rAF loop so it stays fluid without churning
   React. Typography is intentionally tiny — this is peripheral information.
   ========================================================================== */

import { useEffect, useRef, useState } from 'react';
import { onFrame } from '../../core/renderBus';
import { system } from '../../services';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { Telemetry } from '../../core/types';
import './systemHud.css';

function Sparkline({ value }: { value: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 58;
    const H = 14;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const hist = new Array(28).fill(value);
    let acc = 0;

    const off = onFrame((f) => {
      acc += f.dt;
      if (acc < 0.14) return;
      acc = 0;
      hist.push(valueRef.current);
      hist.shift();

      const style = getComputedStyle(canvas);
      const stroke = style.color;

      ctx.clearRect(0, 0, W, H);
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = (i / (hist.length - 1)) * W;
        const y = H - 1 - hist[i] * (H - 2);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.85;
      ctx.stroke();

      // Fill under the curve.
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = stroke;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    return off;
  }, []);

  return <canvas ref={ref} className="shud__spark" />;
}

function Bar({ value, tone }: { value: number; tone?: 'warn' | 'alert' }) {
  return (
    <span className="shud__bar" data-tone={tone}>
      <span style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

export function SystemHUD() {
  const [t, setT] = useState<Telemetry | null>(null);
  const gestureMode = useJarvisStore((s) => s.gestureMode);
  const visionActive = useJarvisStore((s) => s.visionActive);
  const state = useJarvisStore((s) => s.state);
  const focusMode = useJarvisStore((s) => s.focusMode);

  useEffect(() => system.subscribeTelemetry(setT), []);

  if (!t || focusMode) return null;

  const up = t.uptimeSec;
  const uptime = `${String(Math.floor(up / 3600)).padStart(2, '0')}:${String(
    Math.floor((up % 3600) / 60),
  ).padStart(2, '0')}:${String(up % 60).padStart(2, '0')}`;

  const cpuTone = t.cpu > 0.85 ? 'alert' : t.cpu > 0.68 ? 'warn' : undefined;
  const memTone = t.memory > 0.9 ? 'alert' : t.memory > 0.78 ? 'warn' : undefined;

  return (
    <aside className="shud" aria-label="System telemetry">
      <div className="shud__grid">
        <div className="shud__item">
          <span className="hud-label">CPU</span>
          <span className="hud-value">{(t.cpu * 100).toFixed(0)}%</span>
          <Bar value={t.cpu} tone={cpuTone} />
        </div>
        <div className="shud__item">
          <span className="hud-label">Memory</span>
          <span className="hud-value">{(t.memory * 100).toFixed(0)}%</span>
          <Bar value={t.memory} tone={memTone} />
        </div>
        <div className="shud__item">
          <span className="hud-label">GPU</span>
          <span className="hud-value">{(t.gpu * 100).toFixed(0)}%</span>
          <Bar value={t.gpu} />
        </div>
      </div>

      <div className="shud__spark-row">
        <span className="hud-label">Load</span>
        <Sparkline value={t.cpu} />
        <span className="hud-value shud__temp">{t.coreTemp.toFixed(0)}°C</span>
      </div>

      <div className="shud__flags">
        <span className="shud__flag" data-on={t.network === 'ONLINE'}>
          <span className="shud__led" />
          Network
          <em>{t.network}</em>
        </span>
        <span className="shud__flag" data-on={state === 'LISTENING' || state === 'SPEAKING'}>
          <span className="shud__led" />
          Voice
          <em>{state === 'LISTENING' ? 'CAPTURE' : state === 'SPEAKING' ? 'OUTPUT' : 'ACTIVE'}</em>
        </span>
        <span className="shud__flag" data-on={visionActive}>
          <span className="shud__led" />
          Camera
          <em>{visionActive ? 'LIVE' : 'READY'}</em>
        </span>
        <span className="shud__flag" data-on={gestureMode}>
          <span className="shud__led" />
          Gesture
          <em>{gestureMode ? 'TRACKING' : 'STANDBY'}</em>
        </span>
      </div>

      <div className="shud__foot">
        <span className="hud-value">UP {uptime}</span>
        <span className="hud-value">{t.latencyMs.toFixed(0)} ms</span>
        <span className="hud-value">{t.throughput.toFixed(1)} MB/s</span>
      </div>
    </aside>
  );
}
