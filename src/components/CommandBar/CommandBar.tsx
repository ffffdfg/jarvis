/* ============================================================================
   JARVIS — Voice command area (bottom centre)
   Voice is the primary input; the text field is the fallback that keeps the
   whole system operable without a microphone. Deliberately not a chat box:
   no history, no bubbles, no send button styling.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { ai } from '../../services';
import { useJarvisStore } from '../../store/useJarvisStore';
import { VoiceMeter } from '../VoiceVisualizer/VoiceVisualizer';
import './commandBar.css';

interface Props {
  onAsk: (text: string) => void;
  onListen: () => void;
  onStop: () => void;
}

export function CommandBar({ onAsk, onListen, onStop }: Props) {
  const state = useJarvisStore((s) => s.state);
  const focusMode = useJarvisStore((s) => s.focusMode);
  const setCommandDeck = useJarvisStore((s) => s.setCommandDeck);
  const setTranscriptOpen = useJarvisStore((s) => s.setTranscriptOpen);
  const transcriptOpen = useJarvisStore((s) => s.transcriptOpen);
  const transcript = useJarvisStore((s) => s.transcript);

  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const listening = state === 'LISTENING';
  const busy = state === 'THINKING' || state === 'SPEAKING';

  const suggestions = typing && text ? ai.suggest(text) : [];

  const submit = () => {
    const v = text.trim();
    if (!v) return;
    onAsk(v);
    setText('');
    setTyping(false);
    inputRef.current?.blur();
  };

  // "/" focuses the field — a familiar affordance that costs nothing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey) return;
      const el = e.target as HTMLElement;
      if (el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.isContentEditable) return;
      e.preventDefault();
      setTyping(true);
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (focusMode) return null;

  return (
    <div className="cbar" data-listening={listening}>
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.ul
            className="cbar__suggest"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
          >
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onAsk(s);
                    setText('');
                    setTyping(false);
                  }}
                  data-target={s}
                >
                  {s}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <div className="cbar__shell">
        {/* Primary voice trigger */}
        <button
          className="cbar__mic"
          data-active={listening}
          data-target={listening ? 'Stop listening' : 'Speak to JARVIS'}
          onClick={() => (listening ? onStop() : onListen())}
          aria-label={listening ? 'Stop listening' : 'Speak to JARVIS'}
          aria-pressed={listening}
        >
          <span className="cbar__mic-ring" />
          <span className="cbar__mic-core" />
          <svg width="13" height="17" viewBox="0 0 13 17" aria-hidden="true">
            <rect x="4.2" y="0.8" width="4.6" height="9" rx="2.3" fill="currentColor" />
            <path
              d="M1.5 7.6a5 5 0 0 0 10 0M6.5 12.6v3.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="cbar__field">
          {listening ? (
            <div className="cbar__listening">
              <VoiceMeter bars={22} />
              <span className="cbar__listening-text">Listening…</span>
            </div>
          ) : (
            <input
              ref={inputRef}
              className="cbar__input"
              value={text}
              placeholder={busy ? 'JARVIS is responding…' : 'Speak to JARVIS  ·  or type a command'}
              onChange={(e) => {
                setText(e.target.value);
                setTyping(true);
              }}
              onFocus={() => setTyping(true)}
              onBlur={() => setTimeout(() => setTyping(false), 120)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') {
                  setText('');
                  inputRef.current?.blur();
                }
              }}
              aria-label="Command input"
            />
          )}
        </div>

        <div className="cbar__actions">
          <button
            className="cbar__chip"
            onClick={() => setTranscriptOpen(!transcriptOpen)}
            data-target="Voice interaction transcript"
            aria-expanded={transcriptOpen}
          >
            <span className="cbar__chip-dot" data-on={transcript.length > 0} />
            Voice interaction
          </button>
          <button
            className="cbar__chip cbar__chip--icon"
            onClick={() => setCommandDeck(true)}
            data-target="Command deck"
            aria-label="Open command deck"
            title="Command deck  ·  K"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M1.5 3h9M1.5 6h9M1.5 9h5"
                stroke="currentColor"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="cbar__hint">
        <kbd>Space</kbd> talk
        <span />
        <kbd>/</kbd> type
        <span />
        <kbd>R</kbd> radial
        <span />
        <kbd>G</kbd> gestures
        <span />
        <kbd>K</kbd> commands
      </div>
    </div>
  );
}
