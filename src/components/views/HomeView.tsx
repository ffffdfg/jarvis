/* ============================================================================
   JARVIS — Home
   Standby. Almost nothing on screen: two quiet flanking readouts and a hint
   strip. The orb carries the composition; this view exists to *not* compete.
   ========================================================================== */

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CALENDAR, WEATHER } from '../../services/mockData';
import { useJarvisStore } from '../../store/useJarvisStore';
import './home.css';

interface Props {
  onAsk: (text: string) => void;
}

const QUICK = [
  'What is the weather today?',
  'Show memory',
  'Activate vision',
  'Open system control',
];

export function HomeView({ onAsk }: Props) {
  const focusMode = useJarvisStore((s) => s.focusMode);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
  }, []);

  if (focusMode) return null;

  const next = CALENDAR[0];

  return (
    <div className="home">
      {/* Left flank: ambient context */}
      <motion.aside
        className="home__flank home__flank--left"
        initial={{ opacity: 0, x: -20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      >
        <div className="home__card">
          <span className="hud-label">Ambient</span>
          <div className="home__weather">
            <span className="home__temp">{WEATHER.now}°</span>
            <div className="home__weather-meta">
              <span>{WEATHER.condition}</span>
              <span className="home__muted">
                {WEATHER.location} · H {WEATHER.high}° L {WEATHER.low}°
              </span>
            </div>
          </div>
          <div className="home__spark" aria-hidden="true">
            {WEATHER.hourly.map((v, i) => (
              <span
                key={i}
                style={{ height: `${((v - 10) / 12) * 100}%`, animationDelay: `${i * 40}ms` }}
              />
            ))}
          </div>
        </div>
      </motion.aside>

      {/* Right flank: schedule */}
      <motion.aside
        className="home__flank home__flank--right"
        initial={{ opacity: 0, x: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
      >
        <div className="home__card">
          <span className="hud-label">Next</span>
          <div className="home__next">
            <span className="home__next-time">{next.time}</span>
            <span className="home__next-title">{next.title}</span>
            <span className="home__muted">{next.with}</span>
          </div>
          <ul className="home__agenda">
            {CALENDAR.slice(1).map((c) => (
              <li key={c.time}>
                <span className="home__agenda-time">{c.time}</span>
                <span className="home__agenda-title">{c.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.aside>

      {/* Greeting + quick prompts, tucked below the orb label */}
      <motion.div
        className="home__prompts"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.32 }}
      >
        <span className="home__greeting">{greeting}</span>
        <div className="home__chips">
          {QUICK.map((q) => (
            <button key={q} className="home__chip" onClick={() => onAsk(q)} data-target={q}>
              {q}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
