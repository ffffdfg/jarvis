import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, Square } from 'lucide-react';
import type { VoicePhase } from '../hooks/useVoice';
import type { AiMode } from '../state/store';
import { Waveform } from '../ui/Waveform';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface VoiceInputProps {
  mode: AiMode;
  voice: {
    phase: VoicePhase;
    transcript: string;
    meter: number;
    toggle: () => void;
    cancel: () => void;
  };
  onSubmit: (text: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  compact?: boolean;
}

const STATE_LABELS: Record<AiMode, { text: string; color: string }> = {
  idle: { text: '', color: '' },
  listening: { text: 'LISTENING', color: 'text-cyan-300' },
  thinking: { text: 'PROCESSING', color: 'text-violet-300' },
  speaking: { text: 'JARVIS IS SPEAKING', color: 'text-cyan-200' },
  processing: { text: 'COMPILING', color: 'text-violet-300' },
};

/**
 * The central command interface — text input + simulated voice capture.
 */
export function VoiceInput({ mode, voice, onSubmit, disabled, autoFocus, compact = false }: VoiceInputProps) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const listening = mode === 'listening';
  const thinking = mode === 'thinking' || mode === 'processing';
  const speaking = mode === 'speaking';
  const busy = thinking || speaking || listening;
  const state = STATE_LABELS[mode];

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Live transcript flows into the field while listening
  useEffect(() => {
    if (listening) inputRef.current?.focus();
  }, [listening]);

  const submit = () => {
    const value = text.trim();
    if (!value || disabled) return;
    setText('');
    onSubmit(value);
  };

  return (
    <div className={cn('w-full', compact ? 'max-w-xl' : 'max-w-2xl')}>
      {/* Command bar */}
      <div
        className={cn(
          'panel group relative flex items-center gap-2 rounded-2xl transition-all duration-300 focus-within:border-cyan-300/25 focus-within:shadow-[0_0_36px_-14px_rgba(79,227,255,0.4)]',
          compact ? 'px-3 py-2' : 'px-4 py-2.5',
          busy && 'border-cyan-300/25 shadow-[0_0_44px_-12px_rgba(79,227,255,0.4)]',
        )}
      >
        {/* animated underline glow */}
        <span
          className={cn(
            'pointer-events-none absolute inset-x-6 -bottom-px h-px rounded-full transition-all duration-500',
            busy
              ? 'bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent shadow-[0_0_12px_rgba(79,227,255,0.6)]'
              : 'bg-gradient-to-r from-transparent via-slate-400/20 to-transparent',
          )}
        />

        {/* Mic button */}
        <button
          onClick={() => {
            sfx.select();
            voice.toggle();
          }}
          aria-label={listening ? 'Stop listening' : 'Start voice input'}
          className={cn(
            'relative grid shrink-0 place-items-center rounded-full border transition-all duration-300',
            compact ? 'h-9 w-9' : 'h-10 w-10',
            listening
              ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-200 shadow-[0_0_20px_-2px_rgba(79,227,255,0.6)]'
              : 'border-slate-400/15 bg-white/[0.03] text-slate-400 hover:border-cyan-300/30 hover:text-cyan-200 hover:shadow-[0_0_16px_-4px_rgba(79,227,255,0.4)]',
          )}
        >
          {listening && (
            <span className="absolute inset-0 animate-ping rounded-full border border-cyan-300/40" style={{ animationDuration: '1.6s' }} />
          )}
          {listening ? <Square size={13} strokeWidth={2} /> : <Mic size={16} strokeWidth={1.75} />}
        </button>

        {/* Field */}
        <input
          ref={inputRef}
          value={listening ? voice.transcript : text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !listening) submit();
            if (e.key === 'Escape' && listening) voice.cancel();
          }}
          placeholder={
            listening
              ? 'Listening…'
              : thinking
                ? 'Processing your request…'
                : speaking
                  ? 'JARVIS is speaking…'
                  : 'Ask JARVIS anything…'
          }
          disabled={disabled || thinking || speaking}
          aria-label="Ask JARVIS"
          className={cn(
            'min-w-0 flex-1 bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none disabled:opacity-70',
            compact ? 'text-[13.5px]' : 'text-[15px]',
          )}
        />
        {listening && <span className="animate-caret -ml-2 h-4 w-px bg-cyan-300" />}

        {/* Speaking waveform */}
        {speaking && <Waveform meter={voice.meter} bars={18} height={22} className="shrink-0" />}

        {/* Send */}
        <button
          onClick={submit}
          disabled={disabled || !text.trim() || busy}
          aria-label="Send"
          className={cn(
            'grid shrink-0 place-items-center rounded-full border transition-all duration-200',
            compact ? 'h-9 w-9' : 'h-10 w-10',
            text.trim() && !busy
              ? 'border-cyan-300/40 bg-cyan-400/15 text-cyan-200 shadow-[0_0_16px_-4px_rgba(79,227,255,0.5)] hover:bg-cyan-400/25'
              : 'border-slate-400/10 bg-white/[0.02] text-slate-600',
          )}
        >
          <ArrowUp size={16} strokeWidth={1.75} />
        </button>
      </div>

      {/* Status / hint strip */}
      <div className="mt-2.5 flex h-4 items-center justify-center">
        {busy ? (
          <span className={cn('flex items-center gap-2 font-mono text-[10px] tracking-[0.22em]', state.color)}>
            <span className="relative flex h-1.5 w-1.5">
              <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', state.color.includes('violet') ? 'bg-violet-400' : 'bg-cyan-300')} />
              <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', state.color.includes('violet') ? 'bg-violet-400' : 'bg-cyan-300')} />
            </span>
            {state.text}
          </span>
        ) : (
          <span className="label hidden items-center gap-3 sm:flex">
            <span>
              <span className="kbd mr-1">↵</span> send
            </span>
            <span>
              <span className="kbd mr-1">V</span> voice
            </span>
            <span>
              <span className="kbd mr-1">⌘K</span> commands
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
