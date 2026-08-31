import { useEffect, useRef } from 'react';
import { cn } from '../lib/utils';

interface SparklineProps {
  data: number[]; // 0..100
  width?: number;
  height?: number;
  stroke?: string;
  fill?: boolean;
  className?: string;
}

/** Tiny SVG sparkline — telemtry style. */
export function Sparkline({ data, width = 96, height = 28, stroke = 'rgba(79,227,255,0.7)', fill = true, className }: SparklineProps) {
  const path = useRef<string>('');

  useEffect(() => {
    if (data.length < 2) return;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const pts = data.map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - 3 - ((v - min) / range) * (height - 6);
      return [x, y] as const;
    });
    path.current =
      pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ') +
      ` L${width},${height} L0,${height} Z`;
  }, [data, width, height]);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cn('overflow-visible', className)}>
      {fill && path.current && <path d={path.current} fill={stroke.replace(/[\d.]+\)$/, '0.08)')} stroke="none" />}
      {path.current && <path d={path.current.replace(` L${width},${height} L0,${height} Z`, '')} fill="none" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />}
    </svg>
  );
}

interface MiniBarsProps {
  levels: number[]; // 0..1
  active?: boolean;
  color?: string;
  barWidth?: number;
  gap?: number;
  className?: string;
}

/** Animated equalizer bars. */
export function MiniBars({ levels, active = true, color = 'rgba(79,227,255,0.85)', barWidth = 2, gap = 3, className }: MiniBarsProps) {
  return (
    <div className={cn('flex items-end', className)} style={{ gap }}>
      {levels.map((lvl, i) => (
        <div
          key={i}
          className="rounded-full transition-[height] duration-150 ease-out"
          style={{
            width: barWidth,
            height: `${Math.max(8, lvl * 100)}%`,
            minHeight: 3,
            background: active ? color : 'rgba(148,163,184,0.35)',
            opacity: active ? 0.9 : 0.6,
          }}
        />
      ))}
    </div>
  );
}
