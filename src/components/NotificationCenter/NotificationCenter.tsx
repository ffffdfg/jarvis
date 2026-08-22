/* ============================================================================
   JARVIS — Notification centre
   The archive. Slides in from the right; grouped chronologically.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useJarvisStore } from '../../store/useJarvisStore';
import './notifications.css';

function ago(at: number): string {
  const s = Math.floor((Date.now() - at) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export function NotificationCenter() {
  const open = useJarvisStore((s) => s.notificationCenterOpen);
  const setOpen = useJarvisStore((s) => s.setNotificationCenter);
  const notifications = useJarvisStore((s) => s.notifications);
  const dismiss = useJarvisStore((s) => s.dismiss);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="nc__scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            className="nc"
            initial={{ x: '104%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '104%', opacity: 0.4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            aria-label="Notification centre"
          >
            <header className="nc__head">
              <div>
                <span className="nc__title">Notifications</span>
                <span className="nc__count">{notifications.length} total</span>
              </div>
              <button className="nc__close" onClick={() => setOpen(false)} data-target="Close notifications" aria-label="Close">
                <svg width="11" height="11" viewBox="0 0 11 11">
                  <path d="M1.5 1.5l8 8M9.5 1.5l-8 8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            <div className="nc__list">
              {notifications.length === 0 && (
                <p className="nc__empty">No notifications. The system will tell you when something matters.</p>
              )}
              <AnimatePresence initial={false}>
                {notifications.map((n) => (
                  <motion.article
                    key={n.id}
                    className="nc__item"
                    data-tone={n.tone}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 30, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                    layout
                  >
                    <span className="nc__item-edge" />
                    <div className="nc__item-head">
                      <span className="nc__item-title">{n.title}</span>
                      <span className="nc__item-time">{ago(n.at)}</span>
                    </div>
                    <p className="nc__item-body">{n.body}</p>
                    <button
                      className="nc__item-dismiss"
                      onClick={() => dismiss(n.id)}
                      data-target="Dismiss"
                      aria-label={`Dismiss ${n.title}`}
                    >
                      <svg width="9" height="9" viewBox="0 0 9 9">
                        <path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                      </svg>
                    </button>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
