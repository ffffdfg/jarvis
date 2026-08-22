/* ============================================================================
   JARVIS — Command deck
   The keyboard surface: every demo command and navigation target in one
   filterable list. Opened with K, swipe-up, or the bar's menu affordance.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { impulse } from '../../core/renderBus';
import { DEMO_COMMANDS, gesture } from '../../services';
import { useJarvisStore } from '../../store/useJarvisStore';
import type { ViewId } from '../../core/types';
import './commandDeck.css';

interface Entry {
  id: string;
  label: string;
  group: string;
  hint?: string;
  run: () => void;
}

interface Props {
  onAsk: (text: string) => void;
}

export function CommandDeck({ onAsk }: Props) {
  const open = useJarvisStore((s) => s.commandDeckOpen);
  const setOpen = useJarvisStore((s) => s.setCommandDeck);
  const setView = useJarvisStore((s) => s.setView);
  const setRadial = useJarvisStore((s) => s.setRadial);
  const setNC = useJarvisStore((s) => s.setNotificationCenter);
  const setTranscript = useJarvisStore((s) => s.setTranscriptOpen);
  const setFocus = useJarvisStore((s) => s.setFocusMode);
  const gestureMode = useJarvisStore((s) => s.gestureMode);
  const setGestureMode = useJarvisStore((s) => s.setGestureMode);
  const focusMode = useJarvisStore((s) => s.focusMode);

  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = useMemo<Entry[]>(() => {
    const nav: Array<[ViewId, string]> = [
      ['home', 'Home · standby'],
      ['system', 'System control'],
      ['memory', 'Memory core'],
      ['vision', 'Vision'],
      ['music', 'Music'],
      ['files', 'Files'],
      ['settings', 'Settings'],
    ];
    const navEntries: Entry[] = nav.map(([id, label], i) => ({
      id: `nav-${id}`,
      label,
      group: 'Navigate',
      hint: String(i + 1),
      run: () => setView(id),
    }));

    const commandEntries: Entry[] = DEMO_COMMANDS.map((c) => ({
      id: `cmd-${c}`,
      label: c,
      group: 'Say to JARVIS',
      run: () => onAsk(c),
    }));

    const toggles: Entry[] = [
      {
        id: 'tg-gesture',
        label: gestureMode ? 'Disable hand control' : 'Enable hand control',
        group: 'System',
        hint: 'G',
        run: () => {
          gestureMode ? gesture.disable() : gesture.enable();
          setGestureMode(!gestureMode);
        },
      },
      { id: 'tg-radial', label: 'Open radial navigation', group: 'System', hint: 'R', run: () => setRadial(true) },
      { id: 'tg-notify', label: 'Open notifications', group: 'System', hint: 'N', run: () => setNC(true) },
      { id: 'tg-transcript', label: 'Toggle transcript', group: 'System', hint: 'T', run: () => setTranscript(true) },
      {
        id: 'tg-focus',
        label: focusMode ? 'Exit focus mode' : 'Enter focus mode',
        group: 'System',
        run: () => setFocus(!focusMode),
      },
      {
        id: 'tg-full',
        label: document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
        group: 'System',
        hint: 'F',
        run: () => {
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen().catch(() => undefined);
        },
      },
    ];

    return [...commandEntries, ...navEntries, ...toggles];
  }, [focusMode, gestureMode, onAsk, setFocus, setGestureMode, setNC, setRadial, setTranscript, setView]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter(
      (e) => e.label.toLowerCase().includes(needle) || e.group.toLowerCase().includes(needle),
    );
  }, [entries, q]);

  const grouped = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of filtered) {
      const list = m.get(e.group) ?? [];
      list.push(e);
      m.set(e.group, list);
    }
    return [...m.entries()];
  }, [filtered]);

  // Flatten again for index-based keyboard traversal.
  const flat = useMemo(() => grouped.flatMap(([, list]) => list), [grouped]);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setActive(0);
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [q]);

  const runAt = (i: number) => {
    const e = flat[i];
    if (!e) return;
    impulse(0.7);
    setOpen(false);
    // Defer so the deck's exit animation isn't competing with a view change.
    requestAnimationFrame(() => e.run());
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="deck__scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            className="deck"
            initial={{ opacity: 0, y: 26, scale: 0.98, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 20, scale: 0.985, filter: 'blur(8px)' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            role="dialog"
            aria-modal="true"
            aria-label="Command deck"
          >
            <div className="deck__search">
              <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
                <circle cx="5.6" cy="5.6" r="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <path d="M8.6 8.6 12 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search commands…"
                aria-label="Search commands"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActive((i) => Math.min(flat.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActive((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    runAt(active);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setOpen(false);
                  }
                }}
              />
              <kbd>ESC</kbd>
            </div>

            <div className="deck__list">
              {grouped.map(([group, list]) => (
                <section key={group}>
                  <span className="deck__group">{group}</span>
                  <ul>
                    {list.map((e) => {
                      const i = flat.indexOf(e);
                      return (
                        <li key={e.id}>
                          <button
                            data-active={i === active}
                            data-target={e.label}
                            onPointerEnter={() => setActive(i)}
                            onClick={() => runAt(i)}
                          >
                            <span className="deck__label">{e.label}</span>
                            {e.hint && <kbd className="deck__hint">{e.hint}</kbd>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {flat.length === 0 && <p className="deck__empty">No matching commands.</p>}
            </div>

            <footer className="deck__foot">
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> navigate
              </span>
              <span>
                <kbd>↵</kbd> run
              </span>
              <span>{flat.length} commands</span>
            </footer>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
