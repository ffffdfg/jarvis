import { useEffect, useState } from 'react';
import { cn, clamp } from '../lib/utils';

interface GaugeProps {
  value: number; // 0..100
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  label?: string;
  sublabel?: string;
  className?: string;
  animateMs?: number;
}

/** Minimal circular progress meter. */
export function Gauge({
  value,
  size = 64,
  stroke = 3,
  color = 'rgba(79,227,255,0.9)',
  track = 'rgba(148,163,184,0.12)',
  label,
  sublabel,
  className,
  animateMs = 900,
}: GaugeProps) {
  const [display, setDisplay] = useState(0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = clamp(display, 0, 100);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = display;
    const to = clamp(value, 0, 100);
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / animateMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={cn('relative flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {label && <span className="font-mono text-[11px] tabular text-slate-200">{label}</span>}
        {sublabel && <span className="label mt-0.5 !text-[7px]">{sublabel}</span>}
      </div>
    </div>
  );
}
