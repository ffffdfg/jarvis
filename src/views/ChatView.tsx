import { useState } from 'react';
import { motion } from 'motion/react';
import { BrainCircuit, Play, Sparkles } from 'lucide-react';
import type { ChatMessage } from '../data/chat';
import type { UiStore } from '../state/store';
import type { VoiceResult } from '../hooks/useVoice';
import { VoiceInput } from '../components/VoiceInput';
import { Waveform } from '../ui/Waveform';
import { useScrollToBottom } from '../hooks/useInterval';
import { formatTimeShort } from '../lib/utils';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface ChatViewProps {
  store: UiStore;
  messages: ChatMessage[];
  voice: VoiceResult;
  onSend: (text: string) => void;
}

export function ChatView({ store, messages, voice, onSend }: ChatViewProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const ref = useScrollToBottom(messages.length + (store.mode === 'thinking' ? 1 : 0));
  const thinking = store.mode === 'thinking' || store.mode === 'processing';

  const play = (m: ChatMessage) => {
    if (playingId === m.id) {
      setPlayingId(null);
      return;
    }
    sfx.select();
    setPlayingId(m.id);
    window.setTimeout(() => setPlayingId((p) => (p === m.id ? null : p)), 5200);
  };

  return (
    <div className="relative flex h-full flex-col">
      {/* Session header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-400/[0.07] px-5">
        <div className="flex items-center gap-3">
          <span className="font-display text-[13px] font-medium tracking-[0.14em] text-slate-200">CONVERSATION</span>
          <span className="hidden h-3 w-px bg-slate-500/30 sm:block" />
          <span className="label hidden sm:block">SESSION 88F2 · LIVE</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="label hidden md:block">
            <span className="mr-1.5 text-emerald-300/80">●</span>TRANSCRIPTION 100%
          </span>
          <span className="label hidden lg:block">
            <Sparkles size={10} className="mr-1.5 inline text-cyan-300/70" />
            JARVIS CORE 4
          </span>
        </div>
      </div>

      {/* Timeline */}
      <div ref={ref} className="scrollbar flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
          <div className="relative space-y-7">
            {/* Timeline rail */}
            <div aria-hidden className="absolute bottom-2 left-[22px] top-2 w-px bg-gradient-to-b from-transparent via-slate-400/10 to-transparent sm:left-[26px]" />

            {messages.map((m, i) =>
              m.role === 'user' ? (
                <UserMessage key={m.id} message={m} index={i} />
              ) : (
                <AssistantMessage key={m.id} message={m} index={i} playing={playingId === m.id} onPlay={() => play(m)} />
              ),
            )}

            {thinking && <ThinkingRow />}
          </div>
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-slate-400/[0.07] bg-[#070a0f]/60 px-4 py-3.5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl justify-center">
          <VoiceInput mode={store.mode} voice={voice} onSubmit={onSend} compact />
        </div>
      </div>
    </div>
  );
}

function UserMessage({ message, index }: { message: ChatMessage; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative flex justify-end pl-12 pr-10"
    >
      <div className="max-w-[85%]">
        <div className="rounded-xl border border-cyan-300/15 bg-cyan-400/[0.06] px-4 py-2.5">
          <p className="text-[13.5px] leading-relaxed text-slate-100">{message.text}</p>
        </div>
        <p className="label mt-1.5 flex justify-end gap-2 !text-[8px]">
          <span>YOU</span>
          <span>{formatTimeShort(new Date(message.timestamp))}</span>
          <span>{message.tokens}</span>
        </p>
      </div>
      <span className="absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-full border border-slate-400/10 bg-gradient-to-b from-slate-700/60 to-slate-800/60 font-mono text-[10px] text-slate-300">
        SK
      </span>
      <span className="sr-only">Message {index + 1}</span>
    </motion.div>
  );
}

function AssistantMessage({
  message,
  index,
  playing,
  onPlay,
}: {
  message: ChatMessage;
  index: number;
  playing: boolean;
  onPlay: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative flex gap-4 pr-6"
    >
      <span className="relative z-10 mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-cyan-300/20 bg-[#0a1118] font-display text-[13px] font-semibold text-cyan-300 shadow-[0_0_18px_-4px_rgba(79,227,255,0.5)]">
        J
      </span>

      <div className="min-w-0 flex-1">
        <div className="panel-subtle rounded-xl px-4 py-3.5 transition-colors duration-200 hover:border-slate-400/15">
          <div className="mb-1.5 flex items-center gap-3">
            <span className="font-display text-[11px] font-medium tracking-[0.18em] text-cyan-300/90">JARVIS</span>
            <span className="label !text-[8px]">{formatTimeShort(new Date(message.timestamp))}</span>
            <span className="label !text-[8px] text-slate-600">{message.tokens} TOKENS</span>
            <button
              onClick={onPlay}
              aria-label={playing ? 'Stop playback' : 'Play response'}
              className={cn(
                'ml-auto grid h-6 w-6 place-items-center rounded-full border transition-all',
                playing
                  ? 'border-cyan-300/50 bg-cyan-400/15 text-cyan-200'
                  : 'border-slate-400/15 text-slate-500 hover:border-cyan-300/30 hover:text-cyan-200',
              )}
            >
              <Play size={10} strokeWidth={2} className={playing ? '' : 'ml-0.5'} />
            </button>
          </div>

          {message.title && <p className="mb-1.5 text-[13.5px] font-medium text-slate-100">{message.title}</p>}
          {message.text && <p className="text-[13.5px] leading-relaxed text-slate-300">{message.text}</p>}

          {message.items && (
            <div className="mt-3 space-y-1">
              {message.items.map((item) => (
                <div key={item.title} className="flex items-center justify-between gap-4 rounded-lg bg-white/[0.02] px-3 py-2">
                  <span className="flex items-center gap-2.5 text-[12.5px] text-slate-200">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-cyan-300/70" />
                    {item.title}
                  </span>
                  <span className="label shrink-0 !text-[8px]">{item.meta}</span>
                </div>
              ))}
            </div>
          )}

          {message.meta && (
            <div className="mt-3 flex flex-wrap gap-2">
              {message.meta.map((m) => (
                <span key={m.label} className="rounded-md border border-slate-400/10 bg-white/[0.02] px-2 py-1">
                  <span className="label !text-[7px] mr-1.5">{m.label}</span>
                  <span className="font-mono text-[10px] text-slate-200">{m.value}</span>
                </span>
              ))}
            </div>
          )}

          {playing && <Waveform meter={0.55} bars={26} height={20} className="mt-3" />}
        </div>
      </div>
      <span className="sr-only">JARVIS response {index + 1}</span>
    </motion.div>
  );
}

function ThinkingRow() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex gap-4 pr-6"
    >
      <span className="relative z-10 mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-violet-300/25 bg-[#0a1118]">
        <BrainCircuit size={15} className="animate-pulse text-violet-300" />
      </span>
      <div className="panel-subtle flex items-center gap-3 rounded-xl px-4 py-3.5">
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300/80"
              style={{ animationDelay: `${i * 0.18}s`, animationDuration: '1.1s' }}
            />
          ))}
        </span>
        <span className="label !text-[9px] text-violet-300/80">JARVIS IS PROCESSING</span>
      </div>
    </motion.div>
  );
}
