/* ============================================================================
   JARVIS Orb — React shell
   Mounts the WebGL canvas, resolves theme colours from CSS custom properties,
   and feeds the renderer a target profile each frame. React re-renders only
   when the *state* changes; everything continuous happens in the rAF loop.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { OrbRenderer, type OrbInputs } from './renderer';
import { ORB_PROFILE } from '../../core/machine';
import { frame, onFrame } from '../../core/renderBus';
import { useJarvisStore } from '../../store/useJarvisStore';
import './orb.css';

/** Read an `r g b` custom property and convert to linear-ish float triplet. */
function readRGB(styles: CSSStyleDeclaration, name: string): [number, number, number] {
  const raw = styles.getPropertyValue(name).trim();
  const parts = raw.split(/[\s,]+/).map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return [0.25, 0.6, 1];
  return parts.slice(0, 3).map((v) => Math.pow(v / 255, 2.2)) as [number, number, number];
}

export function JarvisOrb({ size = 460 }: { size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<OrbRenderer | null>(null);

  const state = useJarvisStore((s) => s.state);
  const accent = useJarvisStore((s) => s.settings.accent);
  const reducedMotion = useJarvisStore((s) => s.settings.reducedMotion);
  const quality = useJarvisStore((s) => s.settings.quality);

  // Live refs so the rAF loop never closes over stale props.
  const stateRef = useRef(state);
  stateRef.current = state;
  const motionRef = useRef(reducedMotion);
  motionRef.current = reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const renderer = new OrbRenderer(canvas);
    rendererRef.current = renderer;

    // Colours are re-read whenever the accent changes (see dep array).
    const styles = getComputedStyle(document.documentElement);
    const colors = {
      accent: readRGB(styles, '--accent'),
      accentHi: readRGB(styles, '--accent-bright'),
      cyan: readRGB(styles, '--cyan'),
      alert: readRGB(styles, '--alert'),
    };

    const fit = () => {
      const rect = host.getBoundingClientRect();
      // Cap DPR: beyond 2× the shader cost buys nothing visible.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.resize(rect.width, rect.height, dpr);
    };
    fit();

    const ro = new ResizeObserver(fit);
    ro.observe(host);

    const inputs: OrbInputs = {
      profile: ORB_PROFILE[stateRef.current],
      ...colors,
      alertMix: 0,
      reduceMotion: motionRef.current,
      quality: frame.quality,
    };

    const off = onFrame((f) => {
      const st = stateRef.current;
      inputs.profile = ORB_PROFILE[st];
      inputs.alertMix = st === 'ALERT' ? 1 : 0;
      inputs.reduceMotion = motionRef.current;
      inputs.quality = f.quality;

      // Cursor proximity, in orb radii — drives the interference bloom.
      const rect = host.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const d = Math.hypot(f.sx - cx, f.sy - cy);
      f.orbProximity = d / Math.max(1, rect.width * 0.5);

      renderer.render(inputs, f.dt);
    });

    return () => {
      off();
      ro.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
    // Re-create on accent change so the palette uniforms refresh.
  }, [accent, quality]);

  return (
    <div
      ref={hostRef}
      className="orb"
      style={{ width: size, height: size }}
      data-state={state}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="orb__canvas" />
    </div>
  );
}
