/* ============================================================================
   JARVIS — Voice visualiser
   A radial waveform ringing the orb. Reads the shared spectrum from the render
   bus, so mic capture and TTS playback both drive it with no extra plumbing.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { frame, onFrame } from '../../core/renderBus';
import { useJarvisStore } from '../../store/useJarvisStore';
import './voiceViz.css';

interface Props {
  /** Diameter in CSS pixels — should match the orb host. */
  size: number;
}

export function VoiceVisualizer({ size }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useJarvisStore((s) => s.state);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const BINS = 96;
    // Interpolated, smoothed bin values — the raw 32-bin spectrum is too coarse.
    const smooth = new Float32Array(BINS);
    const cx = size / 2;
    const cy = size / 2;
    const baseR = size * 0.29;

    let visible = 0;

    const off = onFrame((f) => {
      const level = Math.max(f.mic, f.tts);
      const active = stateRef.current === 'LISTENING' || stateRef.current === 'SPEAKING';
      // Fade the whole layer in/out rather than popping it.
      visible += ((active ? 1 : 0) - visible) * (1 - Math.pow(0.004, f.dt));
      if (visible < 0.004) {
        ctx.clearRect(0, 0, size, size);
        return;
      }

      const style = getComputedStyle(canvas);
      const stroke = style.color;

      ctx.clearRect(0, 0, size, size);

      // Resample the 32-bin spectrum up to BINS with mirroring so the ring is
      // symmetrical — asymmetric waveforms read as glitchy, not alive.
      const src = f.spectrum;
      for (let i = 0; i < BINS; i++) {
        const halves = BINS / 2;
        const m = i < halves ? i : BINS - 1 - i;
        const pos = (m / halves) * (src.length - 1);
        const i0 = Math.floor(pos);
        const i1 = Math.min(src.length - 1, i0 + 1);
        const fr = pos - i0;
        const v = src[i0] * (1 - fr) + src[i1] * fr;
        smooth[i] += (v - smooth[i]) * 0.3;
      }

      const rot = reduced ? 0 : f.t * 0.16;

      // Outer waveform.
      ctx.beginPath();
      for (let i = 0; i <= BINS; i++) {
        const idx = i % BINS;
        const a = (idx / BINS) * Math.PI * 2 + rot;
        const amp = smooth[idx] * level;
        const r = baseR + amp * size * 0.085;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.globalAlpha = 0.75 * visible;
      ctx.lineWidth = 1.2;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Radial tick marks — sampled sparsely so they read as instrumentation.
      ctx.globalAlpha = 0.4 * visible;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < BINS; i += 2) {
        const a = (i / BINS) * Math.PI * 2 + rot;
        const amp = smooth[i] * level;
        const r0 = baseR + 5;
        const r1 = r0 + amp * size * 0.1;
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    return off;
  }, [size, reduced]);

  return <canvas ref={canvasRef} className="voiceviz" aria-hidden="true" />;
}

/** Compact linear meter used in the command bar. */
export function VoiceMeter({ bars = 18 }: { bars?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const els = Array.from(host.children) as HTMLElement[];

    const off = onFrame((f) => {
      const level = Math.max(f.mic, f.tts);
      for (let i = 0; i < els.length; i++) {
        // Map bars across the low half of the spectrum, where speech lives.
        const pos = (i / els.length) * (frame.spectrum.length * 0.6);
        const v = frame.spectrum[Math.floor(pos)] ?? 0;
        const h = 2 + v * level * 16;
        els[i].style.height = `${h.toFixed(1)}px`;
        els[i].style.opacity = String(0.28 + v * level * 0.72);
      }
    });
    return off;
  }, []);

  return (
    <div ref={ref} className="voicemeter" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}
