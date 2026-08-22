/* ============================================================================
   JARVIS — State machine
   A tiny, explicit transition table. Every state change in the app funnels
   through `resolveTransition`, so illegal jumps are impossible and the orb
   always has a well-defined visual target.
   ========================================================================== */

import type { JarvisState } from './types';

/**
 * Priority decides who wins when two subsystems fight for the orb.
 * Conversation (listening/thinking/speaking) outranks ambient workspace modes;
 * ALERT outranks everything except the boot sequence.
 */
const PRIORITY: Record<JarvisState, number> = {
  BOOTING: 100,
  ALERT: 90,
  LISTENING: 70,
  THINKING: 68,
  SPEAKING: 66,
  VISION: 40,
  SYSTEM_CONTROL: 38,
  GESTURE: 30,
  IDLE: 0,
};

/** States the machine may move to from a given state. */
const TRANSITIONS: Record<JarvisState, JarvisState[]> = {
  BOOTING: ['IDLE'],
  IDLE: ['LISTENING', 'THINKING', 'GESTURE', 'ALERT', 'VISION', 'SYSTEM_CONTROL', 'SPEAKING'],
  LISTENING: ['THINKING', 'IDLE', 'ALERT', 'GESTURE', 'VISION', 'SYSTEM_CONTROL'],
  THINKING: ['SPEAKING', 'IDLE', 'ALERT', 'VISION', 'SYSTEM_CONTROL', 'GESTURE'],
  SPEAKING: ['IDLE', 'LISTENING', 'ALERT', 'THINKING', 'VISION', 'SYSTEM_CONTROL', 'GESTURE'],
  GESTURE: ['IDLE', 'LISTENING', 'THINKING', 'SPEAKING', 'ALERT', 'VISION', 'SYSTEM_CONTROL'],
  ALERT: ['IDLE', 'LISTENING', 'GESTURE', 'VISION', 'SYSTEM_CONTROL', 'SPEAKING', 'THINKING'],
  VISION: ['IDLE', 'LISTENING', 'THINKING', 'SPEAKING', 'ALERT', 'GESTURE', 'SYSTEM_CONTROL'],
  SYSTEM_CONTROL: ['IDLE', 'LISTENING', 'THINKING', 'SPEAKING', 'ALERT', 'GESTURE', 'VISION'],
};

export function canTransition(from: JarvisState, to: JarvisState): boolean {
  if (from === to) return true;
  return TRANSITIONS[from].includes(to);
}

export function resolveTransition(from: JarvisState, to: JarvisState): JarvisState {
  if (from === to) return from;
  if (!canTransition(from, to)) return from;
  return to;
}

export function statePriority(s: JarvisState): number {
  return PRIORITY[s];
}

/** Human-facing copy for each state. Kept here so the orb and HUD never drift. */
export const STATE_COPY: Record<JarvisState, { title: string; sub: string }> = {
  BOOTING: { title: 'JARVIS', sub: 'Initializing' },
  IDLE: { title: 'JARVIS', sub: 'Ready' },
  LISTENING: { title: 'Listening', sub: 'Speak naturally' },
  THINKING: { title: 'Thinking', sub: 'Composing response' },
  SPEAKING: { title: 'Speaking', sub: 'Response active' },
  GESTURE: { title: 'Hand Control', sub: 'Tracking' },
  ALERT: { title: 'System Alert', sub: 'Attention required' },
  VISION: { title: 'Vision', sub: 'Scene analysis' },
  SYSTEM_CONTROL: { title: 'System Control', sub: 'Direct access' },
};

/**
 * Per-state render targets consumed by the WebGL orb. Values are intentionally
 * conservative — the difference between states should read as a change of
 * *character*, not a change of volume.
 */
export interface OrbProfile {
  /** Core luminance multiplier. */
  intensity: number;
  /** Ring angular velocity multiplier. */
  spin: number;
  /** Surface noise turbulence. */
  turbulence: number;
  /** Particle emission density 0..1. */
  density: number;
  /** Volumetric glow radius multiplier. */
  glow: number;
  /** Breathing amplitude. */
  breath: number;
  /** Hue shift in radians away from the accent. */
  hueShift: number;
  /** Ring separation / explode factor. */
  spread: number;
}

export const ORB_PROFILE: Record<JarvisState, OrbProfile> = {
  BOOTING: {
    intensity: 0.35,
    spin: 0.25,
    turbulence: 0.3,
    density: 0.15,
    glow: 0.55,
    breath: 0.2,
    hueShift: -0.05,
    spread: 0.6,
  },
  IDLE: {
    intensity: 0.72,
    spin: 0.5,
    turbulence: 0.42,
    density: 0.34,
    glow: 0.85,
    breath: 1,
    hueShift: 0,
    spread: 1,
  },
  LISTENING: {
    intensity: 1.02,
    spin: 0.82,
    turbulence: 0.72,
    density: 0.68,
    glow: 1.15,
    breath: 0.45,
    hueShift: 0.06,
    spread: 1.08,
  },
  THINKING: {
    intensity: 0.9,
    spin: 1.85,
    turbulence: 1.25,
    density: 0.78,
    glow: 1.0,
    breath: 0.3,
    hueShift: 0.16,
    spread: 1.3,
  },
  SPEAKING: {
    intensity: 1.16,
    spin: 0.95,
    turbulence: 0.9,
    density: 0.86,
    glow: 1.32,
    breath: 0.25,
    hueShift: -0.04,
    spread: 1.14,
  },
  GESTURE: {
    intensity: 0.88,
    spin: 0.72,
    turbulence: 0.55,
    density: 0.62,
    glow: 1.0,
    breath: 0.7,
    hueShift: 0.1,
    spread: 1.18,
  },
  ALERT: {
    intensity: 1.24,
    spin: 1.1,
    turbulence: 1.05,
    density: 0.72,
    glow: 1.45,
    breath: 0.35,
    hueShift: -0.42,
    spread: 0.92,
  },
  VISION: {
    intensity: 0.86,
    spin: 0.62,
    turbulence: 0.6,
    density: 0.55,
    glow: 0.98,
    breath: 0.6,
    hueShift: 0.2,
    spread: 1.22,
  },
  SYSTEM_CONTROL: {
    intensity: 0.84,
    spin: 0.58,
    turbulence: 0.5,
    density: 0.5,
    glow: 0.95,
    breath: 0.65,
    hueShift: -0.12,
    spread: 1.1,
  },
};
