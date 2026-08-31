/**
 * Minimal synthesized UI feedback — tiny oscillator blips, no assets.
 * Only plays after a user gesture (AudioContext autoplay policy) and
 * can be muted from Settings.
 */

type OscType = OscillatorType;

let ctx: AudioContext | null = null;
let enabled = true;

export function setSfxEnabled(value: boolean): void {
  enabled = value;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(
  freq: number,
  duration: number,
  type: OscType = 'sine',
  gain = 0.03,
  delay = 0,
  slideTo?: number,
): void {
  if (!enabled) return;
  const c = audio();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.06);
  } catch {
    /* noop */
  }
}

export const sfx = {
  hover: () => blip(1900, 0.025, 'sine', 0.006),
  tick: () => blip(2400, 0.03, 'sine', 0.014),
  select: () => blip(1350, 0.06, 'sine', 0.024),
  navigate: () => {
    blip(1180, 0.05, 'sine', 0.02);
    blip(1560, 0.06, 'sine', 0.016, 0.04);
  },
  send: () => {
    blip(860, 0.09, 'sine', 0.032);
    blip(1290, 0.12, 'sine', 0.026, 0.055);
  },
  listenOn: () => {
    blip(540, 0.12, 'sine', 0.028);
    blip(810, 0.18, 'sine', 0.024, 0.08);
  },
  listenOff: () => {
    blip(810, 0.1, 'sine', 0.026);
    blip(540, 0.16, 'sine', 0.024, 0.07);
  },
  notify: () => {
    blip(1500, 0.09, 'sine', 0.024);
    blip(2010, 0.16, 'sine', 0.02, 0.08);
  },
  toggleOn: () => blip(620, 0.06, 'triangle', 0.024),
  toggleOff: () => blip(430, 0.06, 'triangle', 0.024),
  dismiss: () => blip(900, 0.07, 'sine', 0.02, undefined, 480),
};
