/* ============================================================================
   JARVIS — Top status bar
   Identity on the left of centre, live clock and session data flanking it.
   Everything here is peripheral; nothing competes with the orb.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useJarvisStore } from '../../store/useJarvisStore';
import { STATE_COPY } from '../../core/machine';
import './statusBar.css';

/** Session coordinates — an easter egg that also reads as instrumentation. */
function useCoordinates() {
  const [c, setC] = useState({ lat: 37.7749, lon: -122.4194, alt: 16 });
  useEffect(() => {
    const id = setInterval(() => {
      setC((p) => ({
        lat: p.lat + (Math.random() - 0.5) * 0.0008,
        lon: p.lon + (Math.random() - 0.5) * 0.0008,
        alt: Math.max(4, p.alt + (Math.random() - 0.5) * 0.6),
      }));
    }, 3200);
    return () => clearInterval(id);
  }, []);
  return c;
}

export function StatusBar() {
  const state = useJarvisStore((s) => s.state);
  const view = useJarvisStore((s) => s.view);
  const focusMode = useJarvisStore((s) => s.focusMode);
  const notifications = useJarvisStore((s) => s.notifications);
  const setNotificationCenter = useJarvisStore((s) => s.setNotificationCenter);
  const ncOpen = useJarvisStore((s) => s.notificationCenterOpen);

  const [now, setNow] = useState(() => new Date());
  const coords = useCoordinates();
  // Session id is minted once — it must not churn with the clock tick.
  const [sessionId] = useState(
    () => `JVS-0x${Math.floor(Math.random() * 65536).toString(16).toUpperCase().padStart(4, '0')}`,
  );

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const unread = notifications.filter((n) => !n.read).length;
  const copy = STATE_COPY[state];

  const time = now.toLocaleTimeString('en-GB', { hour12: false });
  const date = now
    .toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })
    .toUpperCase();

  if (focusMode) {
    return (
      <header className="statusbar statusbar--focus">
        <span className="statusbar__mark">JARVIS</span>
      </header>
    );
  }

  return (
    <header className="statusbar" aria-label="System status">
      {/* Left: session metadata */}
      <div className="statusbar__side statusbar__side--left">
        <span className="hud-label">Session</span>
        <span className="hud-value">{sessionId}</span>
        <span className="statusbar__sep" />
        <span className="hud-label">Node</span>
        <span className="hud-value">LOCAL · SIMULATED</span>
      </div>

      {/* Centre: identity */}
      <div className="statusbar__identity">
        <motion.span
          className="statusbar__mark"
          animate={{
            textShadow:
              state === 'ALERT'
                ? '0 0 22px rgb(255 106 118 / 0.75)'
                : '0 0 24px rgb(var(--accent) / 0.55)',
          }}
          transition={{ duration: 0.4 }}
        >
          JARVIS
        </motion.span>
        <div className="statusbar__state" data-state={state}>
          <span className="statusbar__pip" />
          <span className="statusbar__state-text">
            {state === 'IDLE' ? 'ONLINE' : copy.title.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Right: clock, position, notifications */}
      <div className="statusbar__side statusbar__side--right">
        <button
          className="statusbar__bell"
          onClick={() => setNotificationCenter(!ncOpen)}
          data-target="Notifications"
          aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
          aria-expanded={ncOpen}
        >
          <svg width="11" height="12" viewBox="0 0 11 12" aria-hidden="true">
            <path
              d="M5.5 1a3 3 0 0 0-3 3v2.2L1.4 8.2h8.2L8.5 6.2V4a3 3 0 0 0-3-3ZM4.2 9.6a1.4 1.4 0 0 0 2.6 0"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </svg>
          {unread > 0 && <span className="statusbar__badge">{unread}</span>}
        </button>
        <span className="statusbar__sep" />
        <span className="hud-value statusbar__coords">
          {coords.lat.toFixed(4)}°N {Math.abs(coords.lon).toFixed(4)}°W
        </span>
        <span className="statusbar__sep" />
        <span className="hud-label">{date}</span>
        <span className="statusbar__clock">{time}</span>
      </div>

      {/* Breadcrumb of the active workspace, only when away from home. */}
      {view !== 'home' && (
        <motion.div
          className="statusbar__crumb"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
        >
          {view}
        </motion.div>
      )}
    </header>
  );
}
