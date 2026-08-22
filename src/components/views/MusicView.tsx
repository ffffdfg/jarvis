/* ============================================================================
   JARVIS — Music
   A floating transport. Artwork is generated from the track's gradient pair —
   no image assets, and it always matches the palette.
   ========================================================================== */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { impulse, onFrame } from '../../core/renderBus';
import { music } from '../../services';
import type { MusicState } from '../../services/types';
import './music.css';

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Generated cover art: layered gradients + a deterministic wave motif. */
function Artwork({ art, playing }: { art: [string, string]; playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const S = 184;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = S * dpr;
    canvas.height = S * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = onFrame((f) => {
      ctx.clearRect(0, 0, S, S);

      const g = ctx.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, art[0]);
      g.addColorStop(1, art[1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);

      // Concentric interference rings — slow when paused, alive when playing.
      const t = playing ? f.t : 0;
      ctx.globalCompositeOperation = 'overlay';
      for (let i = 0; i < 7; i++) {
        const r = 20 + i * 16 + Math.sin(t * 0.6 + i * 0.8) * 5;
        ctx.beginPath();
        ctx.arc(S * 0.5, S * 0.56, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${0.06 + (i % 2) * 0.05})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Waveform band.
      ctx.globalCompositeOperation = 'screen';
      ctx.beginPath();
      for (let x = 0; x <= S; x += 3) {
        const n = Math.sin(x * 0.06 + t * 1.4) * Math.sin(x * 0.021 + t * 0.7);
        const y = S * 0.56 + n * (playing ? 16 : 5);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.globalCompositeOperation = 'source-over';
      // Vignette to seat the art in the dark UI.
      const v = ctx.createRadialGradient(S / 2, S / 2, S * 0.2, S / 2, S / 2, S * 0.78);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, S, S);
    });

    return off;
  }, [art, playing]);

  return <canvas ref={ref} className="musview__art" />;
}

export function MusicView() {
  const [s, setS] = useState<MusicState | null>(null);
  const queue = useRef(music.getQueue());

  useEffect(() => music.subscribe(setS), []);

  if (!s) return null;

  const progress = s.positionSec / s.track.durationSec;

  return (
    <div className="musview">
      <HolographicPanel className="musview__player" title="Now Playing" meta={s.playing ? 'PLAYING' : 'PAUSED'} from="bottom" tilt>
        <div className="musview__main">
          <div className="musview__art-wrap" data-playing={s.playing}>
            <Artwork art={s.track.art} playing={s.playing} />
            <div className="musview__art-ring" />
          </div>

          <div className="musview__info">
            <h3 className="musview__title">{s.track.title}</h3>
            <span className="musview__artist">{s.track.artist}</span>
            <span className="musview__album">{s.track.album}</span>

            {/* Progress */}
            <div
              className="musview__progress"
              role="slider"
              tabIndex={0}
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              data-target="Seek"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                music.seek((e.clientX - r.left) / r.width);
                impulse(0.3);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  e.stopPropagation();
                  music.seek(progress + 0.03);
                }
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  e.stopPropagation();
                  music.seek(progress - 0.03);
                }
              }}
            >
              <span className="musview__progress-fill" style={{ width: `${progress * 100}%` }} />
              <span className="musview__progress-knob" style={{ left: `${progress * 100}%` }} />
            </div>
            <div className="musview__times">
              <span className="hud-value">{fmt(s.positionSec)}</span>
              <span className="hud-value">{fmt(s.track.durationSec)}</span>
            </div>

            {/* Transport */}
            <div className="musview__transport">
              <button className="musview__btn" onClick={() => music.prev()} data-target="Previous track" aria-label="Previous track">
                <svg width="14" height="14" viewBox="0 0 14 14">
                  <path d="M11.5 2.5v9L5 7l6.5-4.5ZM3.5 2.5v9" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                className="musview__btn musview__btn--play"
                onClick={() => {
                  music.toggle();
                  impulse(0.6);
                }}
                data-target={s.playing ? 'Pause' : 'Play'}
                aria-label={s.playing ? 'Pause' : 'Play'}
              >
                {s.playing ? (
                  <svg width="16" height="16" viewBox="0 0 16 16">
                    <rect x="4.5" y="3" width="2.6" height="10" rx="0.8" fill="currentColor" />
                    <rect x="8.9" y="3" width="2.6" height="10" rx="0.8" fill="currentColor" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16">
                    <path d="M5 3.2 12.4 8 5 12.8V3.2Z" fill="currentColor" strokeLinejoin="round" strokeWidth="1.4" stroke="currentColor" />
                  </svg>
                )}
              </button>
              <button className="musview__btn" onClick={() => music.next()} data-target="Next track" aria-label="Next track">
                <svg width="14" height="14" viewBox="0 0 14 14">
                  <path d="M2.5 2.5v9L9 7 2.5 2.5ZM10.5 2.5v9" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
              </button>

              <div className="musview__volume">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M1 4.5h2L5.5 2v8L3 7.5H1v-3Z" fill="currentColor" />
                  <path d="M7.4 4a2.8 2.8 0 0 1 0 4" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                </svg>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(s.volume * 100)}
                  onChange={(e) => music.setVolume(Number(e.target.value) / 100)}
                  aria-label="Volume"
                  data-target="Volume"
                />
              </div>
            </div>
          </div>
        </div>
      </HolographicPanel>

      <HolographicPanel className="musview__queue" title="Queue" meta={`${queue.current.length} TRACKS`} from="right">
        <ul>
          {queue.current.map((t, i) => (
            <motion.li
              key={t.id}
              data-current={i === s.index}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04, duration: 0.26 }}
            >
              <button
                onClick={() => {
                  // Step the transport to the chosen index.
                  const delta = i - s.index;
                  for (let k = 0; k < Math.abs(delta); k++) delta > 0 ? music.next() : music.prev();
                  music.play();
                }}
                data-target={`${t.title} by ${t.artist}`}
              >
                <span className="musview__queue-swatch" style={{ background: `linear-gradient(135deg, ${t.art[0]}, ${t.art[1]})` }} />
                <span className="musview__queue-text">
                  <span className="musview__queue-title">{t.title}</span>
                  <span className="musview__queue-artist">{t.artist}</span>
                </span>
                <span className="hud-value">{fmt(t.durationSec)}</span>
                {i === s.index && s.playing && (
                  <span className="musview__eq" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </button>
            </motion.li>
          ))}
        </ul>
      </HolographicPanel>
    </div>
  );
}
