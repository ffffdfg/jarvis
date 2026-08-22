/* ============================================================================
   JARVIS — Transcript
   A minimal record of the voice session. Two-column: role gutter, then text.
   Explicitly not a messaging UI — no bubbles, avatars, or timestamps per line
   unless the reader asks for them by hovering.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useJarvisStore } from '../../store/useJarvisStore';
import './transcript.css';

export function TranscriptPanel() {
  const open = useJarvisStore((s) => s.transcriptOpen);
  const setOpen = useJarvisStore((s) => s.setTranscriptOpen);
  const transcript = useJarvisStore((s) => s.transcript);
  const clear = useJarvisStore((s) => s.clearTranscript);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, transcript.length]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="tscript"
          initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
          transition={{ type: 'spring', stiffness: 280, damping: 32 }}
          aria-label="Voice interaction transcript"
        >
          <header className="tscript__head">
            <span className="tscript__title">Voice interaction</span>
            <div className="tscript__head-actions">
              {transcript.length > 0 && (
                <button onClick={clear} data-target="Clear transcript" className="tscript__clear">
                  Clear
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                data-target="Close transcript"
                aria-label="Close transcript"
                className="tscript__close"
              >
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </header>

          <div className="tscript__list" ref={listRef}>
            {transcript.length === 0 && (
              <p className="tscript__empty">
                No exchanges yet. Press <kbd>Space</kbd> to speak, or type a command.
              </p>
            )}
            {transcript.map((t) => (
              <motion.div
                key={t.id}
                className="tscript__row"
                data-role={t.role}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.24 }}
              >
                <span className="tscript__role">{t.role === 'jarvis' ? 'JARVIS' : t.role === 'user' ? 'USER' : 'SYS'}</span>
                <p className="tscript__text">{t.text}</p>
                <span className="tscript__time">
                  {new Date(t.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
