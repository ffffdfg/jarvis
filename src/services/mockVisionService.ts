/* ============================================================================
   JARVIS — MockVisionService
   Produces a stable set of tracked objects with gentle drift and confidence
   flicker, plus occasional acquisition/loss so the overlay feels live.
   ========================================================================== */

import type { DetectedObject } from '../core/types';
import type { VisionService } from './types';
import { VISION_LABELS } from './mockData';

/**
 * Boxes measured against the simulated camera plate (public/vision/feed-desk.jpg,
 * 1408×768). Coordinates are normalised to the image, and the frame is rendered
 * at the image's native aspect ratio, so overlays land on the real objects.
 */
const LAYOUT: Array<{ label: string; box: DetectedObject['box'] }> = [
  { label: 'Person',     box: { x: 0.252, y: 0.221, w: 0.252, h: 0.690 } },
  { label: 'Laptop',     box: { x: 0.494, y: 0.440, w: 0.107, h: 0.211 } },
  { label: 'Phone',      box: { x: 0.513, y: 0.674, w: 0.076, h: 0.052 } },
  { label: 'Coffee Cup', box: { x: 0.595, y: 0.607, w: 0.043, h: 0.086 } },
  { label: 'Headphones', box: { x: 0.615, y: 0.549, w: 0.072, h: 0.073 } },
  { label: 'Plant',      box: { x: 0.700, y: 0.508, w: 0.060, h: 0.176 } },
];

class MockVision implements VisionService {
  active = false;
  private objects: DetectedObject[] = [];
  private subs = new Set<(o: DetectedObject[]) => void>();
  private raf = 0;
  private phase = 0;

  start(): void {
    if (this.active) return;
    this.active = true;
    this.objects = LAYOUT.map((l, i) => ({
      id: `obj-${i}`,
      label: l.label,
      confidence: VISION_LABELS.find((v) => v.label === l.label)?.base ?? 0.85,
      box: { ...l.box },
      drift: { x: 0, y: 0 },
    }));
    // Objects are acquired progressively, as a real detector would.
    this.objects.forEach((_o, i) => {
      setTimeout(() => {
        if (!this.active) return;
        this.publish();
      }, 220 * i);
    });
    this.loop();
  }

  stop(): void {
    this.active = false;
    cancelAnimationFrame(this.raf);
    this.objects = [];
    this.publish();
  }

  subscribe(fn: (o: DetectedObject[]) => void): () => void {
    this.subs.add(fn);
    fn(this.objects);
    return () => this.subs.delete(fn);
  }

  async analyze(): Promise<{ summary: string; objects: DetectedObject[] }> {
    await new Promise((r) => setTimeout(r, 1200));
    const names = this.objects.map((o) => o.label.toLowerCase());
    const summary = this.objects.length
      ? `Scene contains ${names.slice(0, -1).join(', ')} and a ${names[names.length - 1]}. Workspace, low ambient light.`
      : 'No objects in frame.';
    return { summary, objects: this.objects };
  }

  private loop = (): void => {
    if (!this.active) return;
    this.raf = requestAnimationFrame(this.loop);
    this.phase += 0.016;
    // Publish at ~12 Hz — detectors don't run at display rate.
    if (Math.floor(this.phase * 12) === Math.floor((this.phase - 0.016) * 12)) return;

    for (let i = 0; i < this.objects.length; i++) {
      const o = this.objects[i];
      o.drift.x = Math.sin(this.phase * 0.7 + i * 1.7) * 0.006;
      o.drift.y = Math.cos(this.phase * 0.55 + i * 2.3) * 0.005;
      const base = VISION_LABELS.find((v) => v.label === o.label)?.base ?? 0.85;
      o.confidence = Math.min(
        0.995,
        Math.max(0.42, base + Math.sin(this.phase * 1.4 + i) * 0.035 + (Math.random() - 0.5) * 0.012),
      );
    }
    this.publish();
  };

  private publish(): void {
    const snapshot = this.objects.map((o) => ({ ...o, box: { ...o.box }, drift: { ...o.drift } }));
    for (const fn of this.subs) fn(snapshot);
  }
}

export const mockVisionService: VisionService = new MockVision();
