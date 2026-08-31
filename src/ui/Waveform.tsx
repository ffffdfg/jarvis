import { useEffect, useRef } from 'react';
import { cn } from '../lib/utils';

interface WaveformProps {
  meter: number; // 0..1
  bars?: number;
  active?: boolean;
  color?: string;
  className?: string;
  height?: number;
}

/** Reactive waveform — used by the input row and speaking indicator. */
export function Waveform({
  meter,
  bars = 24,
  active = true,
  color = 'rgba(var(--accent-rgb) / 0.85)',
  className,
  height = 26,
}: WaveformProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--amp', (active ? Math.max(0.12, meter) : 0.08).toFixed(3));
  }, [meter, active]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('flex items-center justify-center', className)}
      style={{ height, gap: Math.max(2, Math.min(5, 72 / bars)) }}
    >
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className="orb-bar"
          style={{
            width: Math.max(1.5, Math.min(3, 56 / bars)),
            height: '100%',
            transformOrigin: '50% 50%',
            animationDelay: `${(i % 7) * -0.11}s`,
            animationDuration: `${0.62 + (i % 4) * 0.11}s`,
            background: color,
            boxShadow: `0 0 6px ${color}`,
          }}
        />
      ))}
    </div>
  );
}
