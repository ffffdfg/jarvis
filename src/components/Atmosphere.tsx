import { useMemo } from 'react';

interface Drift {
  left: string;
  top: string;
  size: number;
  delay: number;
  duration: number;
}

const DRIFTS: Drift[] = [
  { left: '8%', top: '12%', size: 520, delay: 0, duration: 27 },
  { left: '58%', top: '4%', size: 430, delay: -9, duration: 33 },
  { left: '82%', top: '40%', size: 360, delay: -17, duration: 29 },
];

const PARTICLES = [
  { left: '12%', top: '30%', size: 2, delay: 0, duration: 16 },
  { left: '22%', top: '68%', size: 1.5, delay: 3, duration: 21 },
  { left: '31%', top: '18%', size: 1.5, delay: 6, duration: 18 },
  { left: '44%', top: '80%', size: 2, delay: 2, duration: 24 },
  { left: '52%', top: '22%', size: 1.5, delay: 9, duration: 19 },
  { left: '64%', top: '60%', size: 2, delay: 4, duration: 22 },
  { left: '72%', top: '14%', size: 1.5, delay: 7, duration: 17 },
  { left: '81%', top: '72%', size: 2, delay: 1, duration: 25 },
  { left: '90%', top: '24%', size: 1.5, delay: 5, duration: 20 },
  { left: '36%', top: '46%', size: 1.5, delay: 8, duration: 23 },
  { left: '68%', top: '36%', size: 1.5, delay: 11, duration: 19 },
  { left: '17%', top: '86%', size: 1.5, delay: 12, duration: 26 },
];

/**
 * Layered cinematic atmosphere: foundation, radial light, grid,
 * drifting aurora glows, floating dust, noise, vignette.
 */
export function Atmosphere({ reduceMotion = false }: { reduceMotion?: boolean }) {
  const particles = useMemo(
    () =>
      PARTICLES.map((p) => ({
        ...p,
        duration: p.duration * (0.85 + Math.random() * 0.3),
        delay: p.delay + Math.random() * 2,
      })),
    [],
  );

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {/* Foundation */}
      <div className="absolute inset-0 bg-[#05070a]" />

      {/* Primary radial light */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: 'min(140vmin, 1400px)',
          height: 'min(140vmin, 1400px)',
          background:
            'radial-gradient(ellipse at center, rgba(43,92,112,0.16) 0%, rgba(17,32,44,0.08) 34%, transparent 66%)',
        }}
      />

      {/* Drifting aurora washes */}
      {!reduceMotion &&
        DRIFTS.map((d, i) => (
          <div
            key={i}
            className="animate-aurora absolute rounded-full mix-blend-screen"
            style={{
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              background: i === 1
                ? 'radial-gradient(circle, rgba(103,101,224,0.07) 0%, transparent 62%)'
                : 'radial-gradient(circle, rgba(37,161,184,0.08) 0%, transparent 62%)',
              animationDelay: `${d.delay}s`,
              animationDuration: `${d.duration}s`,
            }}
          />
        ))}

      {/* Technical grid, masked to fade at edges */}
      <div
        className="bg-grid absolute inset-0"
        style={{
          maskImage: 'radial-gradient(ellipse 78% 68% at 50% 44%, black 25%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(ellipse 78% 68% at 50% 44%, black 25%, transparent 72%)',
        }}
      />

      {/* Floating dust */}
      {!reduceMotion &&
        particles.map((p, i) => (
          <div
            key={i}
            className="animate-float absolute rounded-full bg-cyan-200/30"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}

      {/* Scanline sweep (very faint, slow) */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent 0 2px, rgba(148,180,220,0.5) 2px 3px)',
        }}
      />

      {/* Grain */}
      <div className="bg-noise absolute inset-0 opacity-[0.05] mix-blend-overlay" />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 120% 90% at 50% 42%, transparent 55%, rgba(2,4,7,0.72) 100%)' }}
      />
    </div>
  );
}
