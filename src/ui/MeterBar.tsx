import { cn } from '../lib/utils';

interface MeterBarProps {
  value: number; // 0..1
  color?: string;
  className?: string;
  height?: number;
}

export function MeterBar({ value, color = 'rgba(79,227,255,0.8)', className, height = 3 }: MeterBarProps) {
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-slate-400/10', className)} style={{ height }}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color, boxShadow: `0 0 8px ${color}` }}
      />
    </div>
  );
}
