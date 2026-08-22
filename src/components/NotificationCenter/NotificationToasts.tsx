/* ============================================================================
   JARVIS — Holographic alerts
   Transient toasts, top-right, below the status bar. Auto-dismiss on a TTL,
   pause on hover, and never stack more than three deep.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { on } from '../../core/bus';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { JarvisNotification } from '../../core/types';
import './notifications.css';

interface Live extends JarvisNotification {
  expires: number;
}

const MAX = 3;

export function NotificationToasts() {
  const [live, setLive] = useState<Live[]>([]);
  const dismiss = useJarvisStore((s) => s.dismiss);
  const setNC = useJarvisStore((s) => s.setNotificationCenter);
  const [paused, setPaused] = useState(false);

  useEffect(
    () =>
      on('notify:push', (n) => {
        if (!n.ttl) return;
        setLive((prev) => [{ ...n, expires: Date.now() + n.ttl }, ...prev].slice(0, MAX));
      }),
    [],
  );

  // Single sweep timer rather than one per toast.
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      const now = Date.now();
      setLive((prev) => prev.filter((n) => n.expires > now));
    }, 250);
    return () => clearInterval(id);
  }, [paused]);

  // While hovered, push expiry forward so nothing vanishes under the cursor.
  useEffect(() => {
    if (!paused) return;
    const id = setInterval(() => {
      setLive((prev) => prev.map((n) => ({ ...n, expires: Date.now() + 1200 })));
    }, 400);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <div
      className="toasts"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      aria-live="polite"
      aria-relevant="additions"
    >
      <AnimatePresence initial={false}>
        {live.map((n) => (
          <motion.article
            key={n.id}
            className="toast"
            data-tone={n.tone}
            initial={{ opacity: 0, x: 40, filter: 'blur(8px)', scale: 0.96 }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, x: 30, filter: 'blur(6px)', scale: 0.97, transition: { duration: 0.24 } }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            layout
          >
            <span className="toast__edge" />
            <div className="toast__head">
              <span className="toast__source">JARVIS</span>
              <span className="toast__time">
                {new Date(n.at).toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <h3 className="toast__title">{n.title}</h3>
            <p className="toast__body">{n.body}</p>
            <div className="toast__actions">
              <button
                onClick={() => {
                  setLive((p) => p.filter((x) => x.id !== n.id));
                  setNC(true);
                }}
                data-target="View notification"
              >
                View
              </button>
              <button
                onClick={() => {
                  setLive((p) => p.filter((x) => x.id !== n.id));
                  dismiss(n.id);
                }}
                data-target="Dismiss notification"
              >
                Dismiss
              </button>
            </div>
            <span className="toast__ttl" style={{ animationDuration: `${n.ttl}ms` }} data-paused={paused} />
          </motion.article>
        ))}
      </AnimatePresence>
    </div>
  );
}
