/* ============================================================================
   JARVIS — MockSystemService
   Emits plausible telemetry with correlated drift (CPU spikes pull memory and
   temperature with them) so the HUD never looks like pure random noise.
   ========================================================================== */

import type { SystemSlider, SystemToggle, Telemetry, FileNode } from '../core/types';
import type { SystemService } from './types';
import { FILES, SYSTEM_SLIDERS, SYSTEM_TOGGLES } from './mockData';

class MockSystem implements SystemService {
  private toggles: SystemToggle[] = SYSTEM_TOGGLES.map((t) => ({ ...t }));
  private sliders: SystemSlider[] = SYSTEM_SLIDERS.map((s) => ({ ...s }));
  private subs = new Set<(t: Telemetry) => void>();
  private timer = 0 as unknown as ReturnType<typeof setInterval>;
  private bootAt = Date.now();

  private t: Telemetry = {
    cpu: 0.32,
    memory: 0.61,
    gpu: 0.24,
    network: 'ONLINE',
    latencyMs: 18,
    uptimeSec: 0,
    coreTemp: 44,
    throughput: 12.4,
  };

  // Slow-moving load target; the visible values chase it.
  private loadTarget = 0.32;
  private phase = Math.random() * 100;

  subscribeTelemetry(fn: (t: Telemetry) => void): () => void {
    this.subs.add(fn);
    fn(this.t);
    if (!this.timer) {
      this.timer = setInterval(() => this.step(), 900);
    }
    return () => {
      this.subs.delete(fn);
      if (this.subs.size === 0) {
        clearInterval(this.timer);
        this.timer = 0 as unknown as ReturnType<typeof setInterval>;
      }
    };
  }

  private step(): void {
    this.phase += 0.09;

    // Occasional workload burst, otherwise a lazy sine drift.
    if (Math.random() < 0.06) this.loadTarget = 0.2 + Math.random() * 0.6;
    const drift = (Math.sin(this.phase) + Math.sin(this.phase * 0.37)) * 0.045;
    const cpuTarget = Math.max(0.06, Math.min(0.97, this.loadTarget + drift));

    this.t.cpu += (cpuTarget - this.t.cpu) * 0.3;
    // Memory trails CPU and never fully releases — like a real long-lived process.
    this.t.memory += (Math.min(0.94, 0.5 + this.t.cpu * 0.34) - this.t.memory) * 0.08;
    this.t.gpu += (Math.max(0.05, this.t.cpu * 0.72 + Math.random() * 0.1) - this.t.gpu) * 0.22;
    this.t.coreTemp += (38 + this.t.cpu * 38 - this.t.coreTemp) * 0.12;
    this.t.latencyMs += (12 + Math.random() * 26 + this.t.cpu * 22 - this.t.latencyMs) * 0.3;
    this.t.throughput += (4 + Math.random() * 22 - this.t.throughput) * 0.25;
    this.t.uptimeSec = Math.floor((Date.now() - this.bootAt) / 1000);

    // Rare, brief network degradation keeps the HUD honest.
    if (this.t.network === 'ONLINE' && Math.random() < 0.012) this.t.network = 'DEGRADED';
    else if (this.t.network === 'DEGRADED' && Math.random() < 0.4) this.t.network = 'ONLINE';

    const snapshot = { ...this.t };
    for (const fn of this.subs) fn(snapshot);
  }

  getToggles(): SystemToggle[] {
    return this.toggles.map((t) => ({ ...t }));
  }

  setToggle(id: string, value: boolean): SystemToggle[] {
    const t = this.toggles.find((x) => x.id === id);
    if (t) {
      t.value = value;
      if (id === 'wifi') t.detail = value ? 'HELIOS-5G · −42 dBm' : 'Disconnected';
      if (id === 'bluetooth') t.detail = value ? '2 devices paired' : 'Off';
      if (id === 'dnd') t.detail = value ? 'Silencing alerts' : 'Scheduled 22:00';
      if (id === 'lowpower') t.detail = value ? 'Throttling to 60%' : 'AC connected';
    }
    return this.getToggles();
  }

  getSliders(): SystemSlider[] {
    return this.sliders.map((s) => ({ ...s }));
  }

  setSlider(id: string, value: number): SystemSlider[] {
    const s = this.sliders.find((x) => x.id === id);
    if (s) s.value = Math.max(0, Math.min(1, value));
    return this.getSliders();
  }

  getFiles(): FileNode[] {
    return FILES.map((f) => ({ ...f }));
  }

  async runDiagnostic(): Promise<{ label: string; value: string; ok: boolean }[]> {
    await new Promise((r) => setTimeout(r, 1500));
    return [
      { label: 'Core integrity', value: 'NOMINAL', ok: true },
      { label: 'Memory index', value: `${35} nodes`, ok: true },
      { label: 'Voice pipeline', value: `${Math.round(this.t.latencyMs)} ms`, ok: this.t.latencyMs < 60 },
      { label: 'Gesture tracker', value: '30 fps', ok: true },
      { label: 'Vision buffer', value: 'READY', ok: true },
      { label: 'Thermal', value: `${Math.round(this.t.coreTemp)} °C`, ok: this.t.coreTemp < 76 },
      { label: 'Uplink', value: this.t.network, ok: this.t.network === 'ONLINE' },
    ];
  }
}

export const mockSystemService: SystemService = new MockSystem();
