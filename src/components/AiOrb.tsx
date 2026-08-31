import { useEffect, useRef } from 'react';
import { AudioLines, Cpu, Loader2, Mic } from 'lucide-react';
import type { AiMode } from '../state/store';
import { cn } from '../lib/utils';

interface AiOrbProps {
  mode: AiMode;
  meter: number; // 0..1
  className?: string;
  onActivate?: () => void;
  chips?: Array<{ label: string; className: string; delay?: number }>;
  compact?: boolean;
}

const BAR_COUNT = 72;

const MODE_HINTS: Record<AiMode, { icon: typeof Mic; label: string; tint: string }> = {
  idle: { icon: Cpu, label: 'IDLE', tint: 'rgba(var(--accent-rgb) / 0.75)' },
  listening: { icon: Mic, label: 'LISTENING', tint: 'rgba(var(--accent-rgb) / 1)' },
  thinking: { icon: Loader2, label: 'PROCESSING', tint: 'rgba(139,140,255,0.95)' },
  speaking: { icon: AudioLines, label: 'SPEAKING', tint: 'rgba(var(--accent-rgb) / 1)' },
  processing: { icon: Cpu, label: 'COMPUTING', tint: 'rgba(139,140,255,0.9)' },
};

/**
 * The AI Core — layered, state-reactive visualizer.
 * Pure CSS/SVG animation; meter drives a CSS variable, no re-renders.
 */
export function AiOrb({ mode, meter, className, onActivate, chips, compact = false }: AiOrbProps) {
  const ampRef = useRef<HTMLDivElement>(null);
  const hint = MODE_HINTS[mode];
  const Icon = hint.icon;
  const active = mode !== 'idle';
  const intense = mode === 'listening' || mode === 'speaking';

  // Push meter into a CSS variable so the 72 bars animate without React re-renders
  useEffect(() => {
    const el = ampRef.current;
    if (!el) return;
    const target = active ? Math.max(0.18, meter) : 0.16;
    el.style.setProperty('--amp', target.toFixed(3));
  }, [meter, active]);

  return (
    <div
      className={cn('relative select-none', compact ? 'h-44 w-44' : 'h-[min(66vw,440px)] w-[min(66vw,440px)]', className)}
    >
      {/* Volumetric ambient glow */}
      <div
        aria-hidden
        className={cn(
          'animate-breathe absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-700',
          active ? 'opacity-90' : 'opacity-60',
        )}
        style={{
          width: '72%',
          height: '72%',
          background: intense
            ? 'radial-gradient(circle, rgba(var(--accent-rgb) / 0.28) 0%, rgba(var(--accent-rgb) / 0.1) 42%, transparent 70%)'
            : mode === 'thinking' || mode === 'processing'
              ? 'radial-gradient(circle, rgba(139,140,255,0.22) 0%, rgba(var(--accent-rgb) / 0.08) 45%, transparent 70%)'
              : 'radial-gradient(circle, rgba(var(--accent-rgb) / 0.16) 0%, rgba(var(--accent-rgb) / 0.05) 45%, transparent 70%)',
          animationDuration: intense ? '2.6s' : mode === 'thinking' ? '2.1s' : '4.4s',
        }}
      />

      {/* Expanding pulse ripples (listening / speaking) */}
      {intense && (
        <div aria-hidden className="absolute inset-0">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="animate-pulse-ring absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ animationDelay: `${i * 0.8}s`, border: '1px solid rgba(var(--accent-rgb) / 0.25)' }}
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onActivate}
        aria-label={onActivate ? 'Expand AI core visualization' : 'AI core'}
        className={cn('group relative block h-full w-full', onActivate ? 'cursor-pointer' : 'cursor-default')}
      >
        {/* Scanner sweep — thinking only */}
        <div
          aria-hidden
          className={cn(
            'absolute inset-[4%] overflow-hidden rounded-full transition-opacity duration-500',
            mode === 'thinking' || mode === 'processing' ? 'opacity-100' : 'opacity-0',
          )}
          style={{
            maskImage: 'radial-gradient(closest-side, black 40%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(closest-side, black 40%, transparent 72%)',
          }}
        >
          <div
            className="absolute inset-x-0 h-1/3"
            style={{
              background: 'linear-gradient(180deg, transparent, rgba(139,140,255,0.14) 70%, rgba(79,227,255,0.22))',
              animation: 'scan-sweep 1.6s cubic-bezier(0.4,0,0.2,1) infinite',
            }}
          />
        </div>

        <svg viewBox="0 0 400 400" className="relative h-full w-full overflow-visible">
          <defs>
            <radialGradient id="core-fill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(var(--accent-rgb) / 0.16)" />
              <stop offset="55%" stopColor="rgba(var(--accent-rgb) / 0.05)" />
              <stop offset="100%" stopColor="rgba(var(--accent-rgb) / 0)" />
            </radialGradient>
            <linearGradient id="hair-fade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(148,163,184,0)" />
              <stop offset="12%" stopColor="rgba(148,163,184,0.22)" />
              <stop offset="88%" stopColor="rgba(148,163,184,0.22)" />
              <stop offset="100%" stopColor="rgba(148,163,184,0)" />
            </linearGradient>
            <linearGradient id="hair-vert" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(148,163,184,0)" />
              <stop offset="12%" stopColor="rgba(148,163,184,0.22)" />
              <stop offset="88%" stopColor="rgba(148,163,184,0.22)" />
              <stop offset="100%" stopColor="rgba(148,163,184,0)" />
            </linearGradient>
          </defs>

          {/* Faint geometry */}
          <polygon
            points="200,96 290,252 110,252"
            fill="none"
            stroke="rgba(var(--accent-rgb) / 0.1)"
            strokeWidth="1"
            className="animate-dash-spin"
            style={{ transformOrigin: '200px 200px', animationDuration: '80s' }}
          />
          <polygon
            points="200,96 290,252 110,252"
            fill="none"
            stroke="rgba(var(--accent-rgb) / 0.16)"
            strokeWidth="1"
            strokeDasharray="6 10"
            className="animate-dash-spin"
            style={{ transformOrigin: '200px 200px', animationDuration: '44s', animationDirection: 'reverse' }}
          />

          {/* Hairline cross */}
          <line x1="16" y1="200" x2="384" y2="200" stroke="url(#hair-fade)" strokeWidth="1" />
          <line x1="200" y1="16" x2="200" y2="384" stroke="url(#hair-vert)" strokeWidth="1" />
          <circle cx="200" cy="200" r="164" fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="1" strokeDasharray="1 5" />

          {/* Core disc */}
          <circle cx="200" cy="200" r="64" fill="url(#core-fill)" />

          {/* Rotating dashed rings */}
          <g className="animate-dash-spin" style={{ transformOrigin: '200px 200px', animationDuration: mode === 'thinking' ? '7s' : '30s' }}>
            <circle
              cx="200"
              cy="200"
              r="88"
              fill="none"
              stroke={active ? 'rgba(var(--accent-rgb) / 0.4)' : 'rgba(var(--accent-rgb) / 0.22)'}
              strokeWidth="1"
              strokeDasharray="40 22 90 60"
              strokeLinecap="round"
            />
          </g>
          <g
            className="animate-dash-spin"
            style={{ transformOrigin: '200px 200px', animationDuration: mode === 'thinking' ? '5s' : '46s', animationDirection: 'reverse' }}
          >
            <circle
              cx="200"
              cy="200"
              r="118"
              fill="none"
              stroke={mode === 'thinking' || mode === 'processing' ? 'rgba(139,140,255,0.5)' : 'rgba(var(--accent-rgb) / 0.2)'}
              strokeWidth="1"
              strokeDasharray="150 30 20 40 6 12"
              strokeLinecap="round"
            />
          </g>

          {/* Tick rings */}
          <g
            className="animate-dash-spin"
            style={{ transformOrigin: '200px 200px', animationDuration: '90s', animationDirection: 'reverse' }}
          >
            {Array.from({ length: 48 }).map((_, i) => {
              const a = (i / 48) * Math.PI * 2;
              const long = i % 4 === 0;
              return (
                <line
                  key={i}
                  x1={200 + Math.cos(a) * 144}
                  y1={200 + Math.sin(a) * 144}
                  x2={200 + Math.cos(a) * (long ? 151 : 148)}
                  y2={200 + Math.sin(a) * (long ? 151 : 148)}
                  stroke="rgba(148,163,184,0.3)"
                  strokeWidth={long ? 1.4 : 1}
                />
              );
            })}
          </g>

          {/* Orbiting node */}
          <g className="animate-dash-spin" style={{ transformOrigin: '200px 200px', animationDuration: mode === 'thinking' ? '6s' : '24s' }}>
            <circle cx="200" cy="70" r="3" fill="rgba(var(--accent-rgb) / 0.9)" style={{ filter: 'drop-shadow(0 0 5px rgba(var(--accent-rgb) / 0.9))' }} />
            <circle cx="200" cy="70" r="7" fill="none" stroke="rgba(var(--accent-rgb) / 0.3)" strokeWidth="1" />
          </g>

          {/* Inner iris */}
          <g
            className="animate-dash-spin"
            style={{ transformOrigin: '200px 200px', animationDuration: '18s', animationDirection: 'reverse' }}
          >
            <circle cx="200" cy="200" r="74" fill="none" stroke="rgba(var(--accent-rgb) / 0.18)" strokeWidth="1" strokeDasharray="3 7" />
          </g>
          <circle cx="200" cy="200" r="46" fill="none" stroke="rgba(var(--accent-rgb) / 0.28)" strokeWidth="1" />

          {/* State glyph */}
          <g transform="translate(200 200)">
            <circle
              r="27"
              fill={active ? 'rgba(var(--accent-rgb) / 0.06)' : 'rgba(var(--accent-rgb) / 0.03)'}
              stroke="rgba(var(--accent-rgb) / 0.25)"
              strokeWidth="1"
            />
            <foreignObject x="-12" y="-12" width="24" height="24">
              <div className="flex h-full w-full items-center justify-center" style={{ color: hint.tint }}>
                <Icon
                  size={22}
                  strokeWidth={1.5}
                  className={mode === 'thinking' ? 'animate-spin' : ''}
                  style={{ animationDuration: '3.2s', filter: `drop-shadow(0 0 6px ${hint.tint})` }}
                />
              </div>
            </foreignObject>
          </g>
        </svg>

        {/* Audio-reactive bar ring */}
        <div
          ref={ampRef}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[27%] w-[27%] -translate-x-1/2 -translate-y-1/2"
        >
          {Array.from({ length: BAR_COUNT }).map((_, i) => (
            <div
              key={i}
              className="absolute bottom-1/2 left-1/2"
              style={{
                width: 2,
                height: '46%',
                transform: `translateX(-50%) rotate(${(i / BAR_COUNT) * 360}deg)`,
                transformOrigin: '50% 100%',
              }}
            >
              <div
                className="orb-bar h-full w-full"
                style={{
                  animationDelay: `${(i % 12) * -0.09}s`,
                  animationDuration: `${0.7 + (i % 5) * 0.13}s`,
                  background: active ? 'rgba(var(--accent-rgb) / 0.75)' : 'rgba(148,163,184,0.4)',
                  boxShadow: active ? '0 0 6px rgba(var(--accent-rgb) / 0.5)' : 'none',
                }}
              />
            </div>
          ))}
        </div>

        {/* Corner brackets */}
        {[['-left-[6px] -top-[6px]', 'border-l border-t'], ['-right-[6px] -top-[6px]', 'border-r border-t'], ['-left-[6px] -bottom-[6px]', 'border-l border-b'], ['-right-[6px] -bottom-[6px]', 'border-r border-b']].map(
          ([pos, sides], i) => (
            <div
              key={i}
              aria-hidden
              className={cn(
                'absolute h-6 w-6 border-cyan-300/30 transition-all duration-700',
                pos,
                sides,
                active ? 'opacity-80' : 'opacity-40',
              )}
            />
          ),
        )}
      </button>

      {/* Floating telemetry chips */}
      {!compact &&
        (chips ?? [
          { label: 'CORE · NOMINAL', className: '-left-2 top-[16%]' },
          { label: 'UPTIME 36:42:11', className: '-right-3 top-[30%]', delay: 1.2 },
          { label: 'ACL 96.4%', className: '-left-1 bottom-[24%]', delay: 2.1 },
          { label: 'LAT 37.7749', className: '-right-2 bottom-[14%]', delay: 0.6 },
        ]).map((chip, i) => (
          <div
            key={chip.label}
            className={cn('animate-float absolute hidden items-center gap-1.5 md:flex', chip.className)}
            style={{ animationDelay: `${chip.delay ?? i * 0.9}s`, animationDuration: `${6 + i * 0.8}s` }}
          >
            <span className="h-px w-3 bg-cyan-300/30" />
            <span className="font-mono text-[9px] tracking-[0.14em] text-slate-500">{chip.label}</span>
          </div>
        ))}
    </div>
  );
}
