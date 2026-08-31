import { cn } from '../lib/utils';

type Tone = 'green' | 'cyan' | 'amber' | 'red' | 'violet' | 'slate';

const TONE_COLORS: Record<Tone, { dot: string; glow: string }> = {
  green: { dot: 'bg-emerald-400', glow: 'shadow-[0_0_10px_1px_rgba(52,211,153,0.5)]' },
  cyan: { dot: 'bg-cyan-300', glow: 'shadow-[0_0_10px_1px_rgba(79,227,255,0.5)]' },
  amber: { dot: 'bg-amber-300', glow: 'shadow-[0_0_10px_1px_rgba(252,211,77,0.5)]' },
  red: { dot: 'bg-rose-400', glow: 'shadow-[0_0_10px_1px_rgba(251,113,133,0.5)]' },
  violet: { dot: 'bg-violet-300', glow: 'shadow-[0_0_10px_1px_rgba(196,181,253,0.5)]' },
  slate: { dot: 'bg-slate-500', glow: '' },
};

interface StatusDotProps {
  tone?: Tone;
  pulse?: boolean;
  size?: number;
  className?: string;
}

export function StatusDot({ tone = 'cyan', pulse = true, size = 6, className }: StatusDotProps) {
  const c = TONE_COLORS[tone];
  return (
    <span className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      {pulse && (
        <span
          className={cn('absolute inset-0 rounded-full animate-ping opacity-40', c.dot)}
          style={{ animationDuration: '2.6s' }}
        />
      )}
      <span className={cn('relative rounded-full', c.dot, c.glow)} style={{ width: size, height: size }} />
    </span>
  );
}
