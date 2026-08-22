/* ============================================================================
   JARVIS — Render bus
   High-frequency signals (audio amplitude, pointer, hand tracking, orb energy)
   must never round-trip through React. They live in one mutable frame object
   that the WebGL renderer and imperative DOM writers read every rAF tick.

   React reads this only through `useFrameValue`, which throttles to a coarse
   quantised value — used for things like "is the cursor over a target".
   ========================================================================== */

import type { JarvisState } from './types';

export interface Frame {
  /** Seconds since boot. Monotonic, pauses with the page. */
  t: number;
  /** Frame delta in seconds, clamped to avoid spiral-of-death on tab restore. */
  dt: number;

  /** Pointer / virtual hand position in CSS pixels. */
  px: number;
  py: number;
  /** Smoothed pointer, spring-followed. Drives parallax + reticle. */
  sx: number;
  sy: number;
  /** Pointer velocity magnitude, px/s. */
  pv: number;
  /** Normalised pointer offset from viewport centre, -1..1. */
  nx: number;
  ny: number;
  /** Distance from pointer to orb centre, in orb radii. 0 = dead centre. */
  orbProximity: number;

  /** 0..1 microphone envelope (simulated). */
  mic: number;
  /** 0..1 TTS output envelope (simulated). */
  tts: number;
  /** 32-bin spectrum, 0..1. Shared by every visualiser. */
  spectrum: Float32Array;

  /** Orb energy: eased composite of state profile + live audio. */
  energy: number;
  /** One-shot impulse, decays to 0. Fired on selection / notification / hit. */
  impulse: number;

  /** Current machine state, mirrored for the renderer. */
  state: JarvisState;

  /** Hand tracking. */
  handActive: boolean;
  handX: number;
  handY: number;
  handRoll: number;
  handPinch: number;

  /** Measured FPS, EMA-smoothed. */
  fps: number;
  /** Adaptive quality 0..1 — renderers scale particle counts by this. */
  quality: number;
}

function makeFrame(): Frame {
  return {
    t: 0,
    dt: 0.016,
    px: 0,
    py: 0,
    sx: 0,
    sy: 0,
    pv: 0,
    nx: 0,
    ny: 0,
    orbProximity: 4,
    mic: 0,
    tts: 0,
    spectrum: new Float32Array(32),
    energy: 0,
    impulse: 0,
    state: 'BOOTING',
    handActive: false,
    handX: 0.5,
    handY: 0.5,
    handRoll: 0,
    handPinch: 0,
    fps: 60,
    quality: 1,
  };
}

export const frame: Frame = makeFrame();

/** Fire a decaying impulse into the visual system. */
export function impulse(strength = 1): void {
  frame.impulse = Math.min(1.6, frame.impulse + strength);
}

/* ---- Central rAF loop ----------------------------------------------------
   One loop for the whole app. Subscribers run in registration order; the WebGL
   orb registers first so it always renders on a fresh frame.               */

type Tick = (f: Frame) => void;
const ticks = new Set<Tick>();
/** Subscribers already reported as faulty, so we log each one only once. */
const faulted = new WeakSet<object>();
let raf = 0;
let last = 0;
let running = false;

function loop(now: number): void {
  raf = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;
  frame.dt = dt;
  frame.t += dt;

  // FPS estimate (EMA). Used by the adaptive quality governor.
  const inst = dt > 0 ? 1 / dt : 60;
  frame.fps += (inst - frame.fps) * 0.05;

  // Pointer spring — critically damped follow for parallax + reticle.
  const k = 1 - Math.pow(0.0016, dt);
  const prevX = frame.sx;
  const prevY = frame.sy;
  frame.sx += (frame.px - frame.sx) * k;
  frame.sy += (frame.py - frame.sy) * k;
  const vx = (frame.sx - prevX) / Math.max(dt, 1e-4);
  const vy = (frame.sy - prevY) / Math.max(dt, 1e-4);
  frame.pv += (Math.hypot(vx, vy) - frame.pv) * 0.2;

  // Impulse decay.
  frame.impulse *= Math.pow(0.02, dt);
  if (frame.impulse < 0.001) frame.impulse = 0;

  // A throwing subscriber must not take down the loop — that would freeze the
  // orb, the HUD and every visualiser at once. Isolate, report once, evict.
  for (const fn of ticks) {
    try {
      fn(frame);
    } catch (err) {
      if (!faulted.has(fn)) {
        faulted.add(fn);
        console.error('[renderBus] frame subscriber failed; detaching:', err);
      }
      ticks.delete(fn);
    }
  }
}

export function onFrame(fn: Tick): () => void {
  ticks.add(fn);
  if (!running) {
    running = true;
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  return () => {
    ticks.delete(fn);
    if (ticks.size === 0 && running) {
      cancelAnimationFrame(raf);
      running = false;
    }
  };
}

/** Pause the loop when the tab is hidden — no wasted GPU in the background. */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (running) {
        cancelAnimationFrame(raf);
        running = false;
      }
    } else if (!running && ticks.size > 0) {
      running = true;
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  });
}
