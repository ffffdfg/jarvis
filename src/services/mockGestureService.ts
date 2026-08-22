/* ============================================================================
   JARVIS — MockGestureService
   Synthesises a 21-landmark hand skeleton that follows the pointer, and
   classifies pointer behaviour into the canonical gesture vocabulary.

   Mapping (pointer fallback, always available):
     move            → point            (drives the holographic cursor)
     mouse down/up   → pinch            (select)
     horizontal flick→ swipe_left/right
     vertical flick  → swipe_up/down
     hold still 700ms→ palm_hold        (contextual menu)
     wheel           → two_finger_pinch (zoom)
     alt + move      → rotate
     right button    → fist             (pause)
     enter gesture   → open_palm
   Keyboard fallback lives in `useGestureControl`.
   ========================================================================== */

import { emit } from '../core/bus';
import { frame } from '../core/renderBus';
import type { GestureEvent, GestureId, HandFrame } from '../core/types';
import type { GestureService } from './types';

/* A relaxed open hand in normalised tracking space, y-down.
   Index order follows the MediaPipe convention so a real tracker can drop in. */
const OPEN_PALM: Array<[number, number, number]> = [
  [0.5, 0.92, 0], // 0 wrist
  [0.36, 0.85, 0.01], [0.28, 0.74, 0.02], [0.23, 0.64, 0.03], [0.19, 0.55, 0.04], // thumb
  [0.4, 0.6, 0], [0.38, 0.44, 0.01], [0.37, 0.33, 0.02], [0.36, 0.24, 0.03], // index
  [0.5, 0.57, 0], [0.5, 0.39, 0.01], [0.5, 0.27, 0.02], [0.5, 0.17, 0.03], // middle
  [0.6, 0.59, 0], [0.62, 0.42, 0.01], [0.63, 0.31, 0.02], [0.64, 0.22, 0.03], // ring
  [0.69, 0.64, 0], [0.73, 0.51, 0.01], [0.75, 0.42, 0.02], [0.77, 0.34, 0.03], // pinky
];

/** Curl a finger chain toward the palm by `amount` (0 = open, 1 = closed). */
function curl(
  pts: Array<{ x: number; y: number; z: number }>,
  chain: number[],
  amount: number,
): void {
  const wrist = pts[0];
  for (let i = 0; i < chain.length; i++) {
    const p = pts[chain[i]];
    // Deeper joints curl more.
    const w = amount * ((i + 1) / chain.length) * 0.82;
    p.x += (wrist.x - p.x) * w * 0.55;
    p.y += (wrist.y - p.y) * w * 0.8;
  }
}

const CHAINS = {
  thumb: [1, 2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
};

const FLICK_SPEED = 1300; // px/s threshold for a swipe
const HOLD_MS = 700;
const HOLD_RADIUS = 26;

/**
 * Gesture inference is suppressed over real controls. Without this, dragging a
 * volume slider reads as a swipe and navigates away, and resting the cursor in
 * a text field opens the radial menu.
 */
const INTERACTIVE = 'input, textarea, select, [role="slider"], [contenteditable="true"]';

function overControl(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest(INTERACTIVE);
}

class MockGesture implements GestureService {
  enabled = false;

  private landmarks = OPEN_PALM.map(([x, y, z]) => ({ x, y, z }));
  private pose: GestureId = 'point';
  private poseAmount = 0; // 0..1 blend toward a closed pose
  private raf = 0;
  private lastX = 0;
  private lastY = 0;
  private holdTimer = 0 as unknown as ReturnType<typeof setTimeout>;
  private holdOrigin = { x: 0, y: 0 };
  private lastSwipe = 0;
  private lastRoll = 0;
  private dragging = false;
  private detach: Array<() => void> = [];

  enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    frame.handActive = true;
    emit('gesture:enabled', { enabled: true });
    this.bind();
    this.loop();
    // A real tracker announces acquisition; so do we.
    this.fire('open_palm', 0.98);
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    frame.handActive = false;
    frame.handPinch = 0;
    emit('gesture:enabled', { enabled: false });
    cancelAnimationFrame(this.raf);
    clearTimeout(this.holdTimer);
    for (const off of this.detach) off();
    this.detach = [];
    emit('gesture:frame', this.snapshot(false));
  }

  dispatch(id: string, value?: number): void {
    // Injected gestures are flagged `synthetic`: unlike a real pointer pinch,
    // they produce no native click, so the consumer must synthesise one.
    this.fire(id as GestureId, 0.9 + Math.random() * 0.09, value, 'synthetic');
    // Briefly morph the skeleton so the HUD reflects the injected pose.
    this.applyPose(id as GestureId);
  }

  private bind(): void {
    const onMove = (e: PointerEvent) => {
      const suppressed = overControl(e.target) || this.dragging;
      const vx = (e.clientX - this.lastX) / Math.max(0.001, frame.dt);
      const vy = (e.clientY - this.lastY) / Math.max(0.001, frame.dt);
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      frame.handX = e.clientX / window.innerWidth;
      frame.handY = e.clientY / window.innerHeight;

      if (e.altKey) {
        // Rotate: map horizontal travel to palm roll.
        const roll = ((e.clientX / window.innerWidth) - 0.5) * Math.PI * 1.6;
        frame.handRoll = roll;
        if (Math.abs(roll - this.lastRoll) > 0.12) {
          this.lastRoll = roll;
          this.applyPose('rotate');
          this.fire('rotate', 0.93, roll);
        }
        return;
      }

      const speed = Math.hypot(vx, vy);
      const now = performance.now();
      if (!suppressed && speed > FLICK_SPEED && now - this.lastSwipe > 420) {
        this.lastSwipe = now;
        const id: GestureId =
          Math.abs(vx) > Math.abs(vy)
            ? vx > 0
              ? 'swipe_right'
              : 'swipe_left'
            : vy > 0
              ? 'swipe_down'
              : 'swipe_up';
        this.applyPose(id);
        this.fire(id, 0.88 + Math.random() * 0.1);
      } else if (this.pose !== 'pinch' && this.pose !== 'fist') {
        this.applyPose('point');
      }

      // Palm-hold: stay still over open space to open the contextual menu.
      if (Math.hypot(e.clientX - this.holdOrigin.x, e.clientY - this.holdOrigin.y) > HOLD_RADIUS) {
        this.holdOrigin = { x: e.clientX, y: e.clientY };
        clearTimeout(this.holdTimer);
        if (suppressed) return;
        this.holdTimer = setTimeout(() => {
          if (!this.enabled) return;
          this.applyPose('palm_hold');
          this.fire('palm_hold', 0.95);
        }, HOLD_MS);
      }
    };

    const onDown = (e: PointerEvent) => {
      // A press on a control starts a drag: hold off gesture inference until up.
      this.dragging = overControl(e.target);
      clearTimeout(this.holdTimer);
      if (e.button === 2) {
        this.applyPose('fist');
        this.fire('fist', 0.96);
        return;
      }
      this.applyPose('pinch');
      frame.handPinch = 1;
      this.fire('pinch', 0.97);
    };

    const onUp = () => {
      this.dragging = false;
      frame.handPinch = 0;
      if (this.pose === 'pinch' || this.pose === 'fist') this.applyPose('point');
    };

    const onWheel = (e: WheelEvent) => {
      // Let genuinely scrollable regions scroll.
      if (
        e.target instanceof Element &&
        e.target.closest('.nc__list, .deck__list, .tscript__list, .ghud__legend')
      ) {
        return;
      }
      this.applyPose('two_finger_pinch');
      this.fire('two_finger_pinch', 0.92, -e.deltaY / 500);
    };

    const onContext = (e: MouseEvent) => {
      // Right-click is the fist gesture; suppress the browser menu in hand mode.
      e.preventDefault();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('contextmenu', onContext);
    this.detach = [
      () => window.removeEventListener('pointermove', onMove),
      () => window.removeEventListener('pointerdown', onDown),
      () => window.removeEventListener('pointerup', onUp),
      () => window.removeEventListener('wheel', onWheel),
      () => window.removeEventListener('contextmenu', onContext),
    ];
  }

  private applyPose(id: GestureId): void {
    this.pose = id;
    this.poseAmount = 0;
  }

  /** Rebuild the skeleton each frame from the current pose + a breathing idle. */
  private loop = (): void => {
    if (!this.enabled) return;
    this.raf = requestAnimationFrame(this.loop);

    this.poseAmount += (1 - this.poseAmount) * 0.16;
    const t = frame.t;
    const pts = OPEN_PALM.map(([x, y, z]) => ({ x, y, z }));

    // Living hand: micro-tremor so the skeleton never looks frozen.
    for (let i = 0; i < pts.length; i++) {
      pts[i].x += Math.sin(t * 1.7 + i * 0.9) * 0.004;
      pts[i].y += Math.cos(t * 2.1 + i * 0.7) * 0.004;
    }

    const a = this.poseAmount;
    switch (this.pose) {
      case 'point':
        curl(pts, CHAINS.middle, 0.85 * a);
        curl(pts, CHAINS.ring, 0.9 * a);
        curl(pts, CHAINS.pinky, 0.92 * a);
        curl(pts, CHAINS.thumb, 0.4 * a);
        break;
      case 'pinch': {
        curl(pts, CHAINS.middle, 0.55 * a);
        curl(pts, CHAINS.ring, 0.7 * a);
        curl(pts, CHAINS.pinky, 0.78 * a);
        // Bring thumb tip and index tip together.
        const tip = pts[8];
        const thumb = pts[4];
        const mx = (tip.x + thumb.x) / 2;
        const my = (tip.y + thumb.y) / 2;
        tip.x += (mx - tip.x) * a;
        tip.y += (my - tip.y) * a;
        thumb.x += (mx - thumb.x) * a;
        thumb.y += (my - thumb.y) * a;
        break;
      }
      case 'two_finger_pinch':
        curl(pts, CHAINS.ring, 0.8 * a);
        curl(pts, CHAINS.pinky, 0.85 * a);
        break;
      case 'fist':
        curl(pts, CHAINS.index, 0.95 * a);
        curl(pts, CHAINS.middle, 0.95 * a);
        curl(pts, CHAINS.ring, 0.95 * a);
        curl(pts, CHAINS.pinky, 0.95 * a);
        curl(pts, CHAINS.thumb, 0.6 * a);
        break;
      case 'rotate': {
        const roll = frame.handRoll;
        const cos = Math.cos(roll * 0.5);
        const sin = Math.sin(roll * 0.5);
        for (const p of pts) {
          const dx = p.x - 0.5;
          const dy = p.y - 0.7;
          p.x = 0.5 + dx * cos - dy * sin;
          p.y = 0.7 + dx * sin + dy * cos;
        }
        break;
      }
      case 'swipe_left':
      case 'swipe_right': {
        const dir = this.pose === 'swipe_right' ? 1 : -1;
        for (const p of pts) p.x += dir * 0.1 * (1 - a);
        break;
      }
      case 'swipe_up':
      case 'swipe_down': {
        const dir = this.pose === 'swipe_down' ? 1 : -1;
        for (const p of pts) p.y += dir * 0.1 * (1 - a);
        break;
      }
      default:
        break;
    }

    this.landmarks = pts;
    emit('gesture:frame', this.snapshot(true));
  };

  private snapshot(tracked: boolean): HandFrame {
    return {
      landmarks: this.landmarks,
      gesture: tracked ? this.pose : null,
      confidence: tracked ? 0.9 + Math.sin(frame.t * 1.3) * 0.06 : 0,
      position: { x: frame.handX, y: frame.handY },
      roll: frame.handRoll,
      tracked,
    };
  }

  private fire(
    id: GestureId,
    confidence: number,
    value?: number,
    source: GestureEvent['source'] = 'pointer',
  ): void {
    const ev: GestureEvent = {
      id,
      confidence,
      position: { x: frame.handX, y: frame.handY },
      value,
      source,
      at: performance.now(),
    };
    emit('gesture:event', ev);
  }
}

export const mockGestureService: GestureService = new MockGesture();

export const GESTURE_LABEL: Record<GestureId, string> = {
  open_palm: 'Open Palm',
  pinch: 'Pinch',
  swipe_left: 'Swipe Left',
  swipe_right: 'Swipe Right',
  swipe_up: 'Swipe Up',
  swipe_down: 'Swipe Down',
  two_finger_pinch: 'Two-Finger Pinch',
  fist: 'Fist',
  point: 'Point',
  rotate: 'Rotate Hand',
  palm_hold: 'Palm Hold',
};

export const GESTURE_ACTION: Record<GestureId, string> = {
  open_palm: 'Engage gesture mode',
  pinch: 'Select',
  swipe_left: 'Previous interface',
  swipe_right: 'Next interface',
  swipe_up: 'Open command deck',
  swipe_down: 'Dismiss overlay',
  two_finger_pinch: 'Zoom',
  fist: 'Pause interaction',
  point: 'Move cursor',
  rotate: 'Rotate elements',
  palm_hold: 'Contextual menu',
};
