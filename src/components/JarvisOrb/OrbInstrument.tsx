/* ============================================================================
   JARVIS — Orb instrument ring
   Crisp vector detail layered over the shader: graduated ticks, arc segments
   and a live readout. SVG stays sharp at any DPI where shader-drawn hairlines
   would shimmer.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { onFrame } from '../../core/renderBus';
import { useJarvisStore } from '../../store/useJarvisStore';

const R = 168;
const TICKS = 72;

export function OrbInstrument() {
  const state = useJarvisStore((s) => s.state);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const arcRef = useRef<SVGGElement>(null);
  const readoutRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    if (reduced) return;
    let acc = 0;
    const off = onFrame((f) => {
      if (arcRef.current) {
        // Counter-rotating arc, speed tied to the live energy level.
        arcRef.current.style.transform = `rotate(${-f.t * (8 + f.energy * 26)}deg)`;
      }
      acc += f.dt;
      if (acc > 0.2 && readoutRef.current) {
        acc = 0;
        // A quiet diagnostic figure — an easter egg that reads as instrumentation.
        readoutRef.current.textContent = `Δ ${(f.energy * 100).toFixed(1)}  ƒ ${f.fps.toFixed(0)}`;
      }
    });
    return off;
  }, [reduced]);

  return (
    <div className="orb-instrument" aria-hidden="true">
      <svg viewBox="-200 -200 400 400" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="orbArc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.9" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Graduated tick ring */}
        <g className="orb-instrument__ticks">
          {Array.from({ length: TICKS }, (_, i) => {
            const a = (i / TICKS) * Math.PI * 2;
            const major = i % 6 === 0;
            const len = major ? 8 : 3.5;
            const r0 = R;
            const r1 = R + len;
            return (
              <line
                key={i}
                x1={Math.cos(a) * r0}
                y1={Math.sin(a) * r0}
                x2={Math.cos(a) * r1}
                y2={Math.sin(a) * r1}
                stroke="currentColor"
                strokeWidth={major ? 1 : 0.6}
                opacity={major ? 0.55 : 0.25}
              />
            );
          })}
        </g>

        {/* Broken outer arcs */}
        <g ref={arcRef} style={{ transformOrigin: '0px 0px' }}>
          <circle
            r={R + 18}
            fill="none"
            stroke="url(#orbArc)"
            strokeWidth="1"
            strokeDasharray="120 40 24 60"
            opacity="0.7"
          />
          <circle
            r={R + 27}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="3 14"
            opacity="0.35"
          />
        </g>

        {/* Cardinal markers */}
        {[0, 90, 180, 270].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <g key={deg} opacity="0.5">
              <circle cx={Math.cos(a) * (R + 18)} cy={Math.sin(a) * (R + 18)} r="1.6" fill="currentColor" />
            </g>
          );
        })}

        {/* Live readout, bottom of the ring */}
        <text
          ref={readoutRef}
          x="0"
          y={R + 44}
          textAnchor="middle"
          fill="currentColor"
          opacity="0.45"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            letterSpacing: '0.1em',
          }}
        >
          Δ 0.0 ƒ 60
        </text>

        {/* State-coded arc segment */}
        <circle
          r={R + 9}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray={`${state === 'THINKING' ? 260 : 90} 1000`}
          opacity="0.55"
          style={{
            transition: 'stroke-dasharray 600ms cubic-bezier(0.16,1,0.3,1)',
            transformOrigin: '0px 0px',
          }}
          className="orb-instrument__ring--rev"
        />
      </svg>
    </div>
  );
}
