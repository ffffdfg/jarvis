/* ============================================================================
   JARVIS — Atmosphere
   A canvas dust field plus CSS gradient/grid layers. Deliberately quiet: the
   background should register as depth, never as decoration.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { frame, onFrame } from '../../core/renderBus';
import { useJarvisStore } from '../../store/useJarvisStore';
import './background.css';

interface Mote {
  x: number;
  y: number;
  z: number; // 0..1 depth → size, speed, opacity
  vx: number;
  vy: number;
  ph: number;
}

export function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const scanning = useJarvisStore((s) => s.scanning);
  const state = useJarvisStore((s) => s.state);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let motes: Mote[] = [];

    const seed = () => {
      // Density scales with area but is capped — ultrawides shouldn't melt.
      const target = Math.min(180, Math.round((w * h) / 26000) + 40);
      const count = Math.round(target * Math.max(0.25, frame.quality));
      motes = Array.from({ length: count }, () => {
        const z = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          vx: (Math.random() - 0.5) * (4 + z * 10),
          vy: (Math.random() - 0.5) * (4 + z * 10) - 2,
          ph: Math.random() * Math.PI * 2,
        };
      });
    };

    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    fit();
    window.addEventListener('resize', fit);

    const accentOf = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      const [r, g, b] = raw.split(/[\s,]+/).map(Number);
      return Number.isFinite(r) ? { r, g, b } : { r: 64, g: 156, b: 255 };
    };
    let accent = accentOf();
    const accentTimer = setInterval(() => {
      accent = accentOf();
    }, 1000);

    const off = onFrame((f) => {
      ctx.clearRect(0, 0, w, h);
      const motion = reduced ? 0.12 : 1;

      // Parallax: the field counter-drifts against the cursor.
      const ox = -f.nx * 14;
      const oy = -f.ny * 14;

      for (const m of motes) {
        m.x += m.vx * f.dt * motion;
        m.y += m.vy * f.dt * motion;
        m.ph += f.dt * (0.4 + m.z);

        // Wrap with margin so motes never pop at the edges.
        if (m.x < -20) m.x = w + 20;
        if (m.x > w + 20) m.x = -20;
        if (m.y < -20) m.y = h + 20;
        if (m.y > h + 20) m.y = -20;

        const twinkle = 0.55 + Math.sin(m.ph) * 0.45;
        const size = 0.35 + m.z * 1.15;
        const alpha = (0.05 + m.z * 0.16) * twinkle;

        ctx.fillStyle = `rgba(${accent.r},${accent.g},${accent.b},${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x + ox * m.z, m.y + oy * m.z, size, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    return () => {
      off();
      clearInterval(accentTimer);
      window.removeEventListener('resize', fit);
    };
  }, [reduced]);

  return (
    <div className="bg" aria-hidden="true" data-state={state}>
      <div className="bg__base" />
      <div className="bg__aurora" />
      <div className="bg__grid" />
      <div className="bg__vignette" />
      <canvas ref={canvasRef} className="bg__motes" />
      <div className="bg__scanline" />
      {scanning && <div className="bg__sweep" />}
      <div className="bg__noise" />
    </div>
  );
}
