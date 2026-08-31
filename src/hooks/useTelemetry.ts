import { useCallback, useRef, useState } from 'react';
import { useInterval } from './useInterval';

export interface Telemetry {
  cpu: number;
  mem: number;
  net: number;
  temp: number;
}

const BASE: Telemetry = { cpu: 42, mem: 61, net: 76, temp: 43 };

/** Drifting system telemetry with occasional spike events. */
export function useTelemetry(onSpike?: () => void): Telemetry {
  const [values, setValues] = useState<Telemetry>(BASE);
  const phase = useRef({ cpu: Math.random() * 6, mem: Math.random() * 6, net: Math.random() * 6, temp: Math.random() * 6 });
  const spike = useRef({ until: 0, notified: true });

  const tick = useCallback(() => {
    const t = Date.now();
    setValues(() => {
      const v = { ...BASE };
      v.cpu = clampWave(42, phase.current.cpu, 0.55, 8) + (t < spike.current.until ? 34 : 0);
      v.mem = clampWave(61, phase.current.mem, 0.32, 3);
      v.net = clampWave(76, phase.current.net, 0.5, 12);
      v.temp = clampWave(43, phase.current.temp, 0.25, 2) + (t < spike.current.until ? 6 : 0);
      if (v.cpu > 78 && !spike.current.notified && t > spike.current.until) {
        spike.current.notified = true;
        queueMicrotask(() => onSpike?.());
      }
      return v;
    });
  }, [onSpike]);

  // Occasionally schedule a workload spike
  useInterval(() => {
    if (Math.random() < 0.12) {
      spike.current = { until: Date.now() + 5200, notified: false };
    }
  }, 14000);

  useInterval(tick, 2200);
  return values;
}

function clampWave(base: number, phase: number, amplitude: number, period: number): number {
  const t = performance.now() / 1000;
  const wave = Math.sin(t * (Math.PI * 2) / period + phase);
  const noise = Math.sin(t * 0.9 + phase * 2.3) * amplitude * 0.4;
  return Math.round(Math.min(97, Math.max(4, base + wave * amplitude + noise)));
}
