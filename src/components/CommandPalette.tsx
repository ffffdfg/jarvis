import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BrainCircuit,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  MessageSquareText,
  Mic,
  Moon,
  Search,
  Settings,
  Sparkles,
  Timer,
  Volume2,
  Briefcase,
  type LucideIcon,
} from 'lucide-react';
import type { UiStore, View } from '../state/store';
import { sfx } from '../lib/sfx';
import { cn } from '../lib/utils';

export type PaletteAction =
  | { kind: 'view'; view: View }
  | { kind: 'voice' }
  | { kind: 'ask'; text: string }
  | { kind: 'focus' }
  | { kind: 'intel' }
  | { kind: 'sound' }
  | { kind: 'summarize' };

export interface PaletteCommand {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  kbd?: string;
  action: PaletteAction;
}

const COMMANDS: PaletteCommand[] = [
  { id: 'home', label: 'Return home', hint: 'Command center', icon: LayoutDashboard, kbd: '⌘1', action: { kind: 'view', view: 'home' } },
  { id: 'voice', label: 'Start voice mode', hint: 'Open the mic and listen', icon: Mic, kbd: 'V', action: { kind: 'voice' } },
  { id: 'summarize', label: 'Summarize my day', hint: 'Ask JARVIS for a daily digest', icon: Sparkles, action: { kind: 'summarize' } },
  { id: 'brief', label: 'Prepare meeting briefing', hint: 'Product review · 4:30 PM', icon: CalendarClock, action: { kind: 'ask', text: 'Prepare me for the meeting' } },
  { id: 'tasks-ask', label: 'Check my tasks', hint: 'Ask JARVIS for open items', icon: CheckSquare, action: { kind: 'ask', text: "What's on my task list?" } },
  { id: 'focus', label: 'Start focus mode', hint: 'Silence non-critical signals', icon: Timer, action: { kind: 'focus' } },
  { id: 'chat', label: 'Open conversations', hint: 'Voice & text sessions', icon: MessageSquareText, kbd: '⌘2', action: { kind: 'view', view: 'chat' } },
  { id: 'projects', label: 'Open projects', hint: 'Active initiatives', icon: Briefcase, action: { kind: 'view', view: 'projects' } },
  { id: 'memory', label: 'Open memory explorer', hint: 'Stored knowledge graph', icon: BrainCircuit, action: { kind: 'view', view: 'memory' } },
  { id: 'tasks', label: 'Open task manager', hint: 'Coordinated actions', icon: CheckSquare, action: { kind: 'view', view: 'tasks' } },
  { id: 'system', label: 'System telemetry', hint: 'Diagnostics & uptime', icon: Activity, action: { kind: 'view', view: 'system' } },
  { id: 'settings', label: 'Open settings', hint: 'Core configuration', icon: Settings, action: { kind: 'view', view: 'settings' } },
  { id: 'intel', label: 'Toggle intelligence panel', hint: 'Context sidebar', icon: LayoutDashboard, action: { kind: 'intel' } },
  { id: 'sound', label: 'Toggle sound effects', hint: 'Interface audio feedback', icon: Volume2, action: { kind: 'sound' } },
  { id: 'dark', label: 'Night calibration', hint: 'Dim peripheral glow', icon: Moon, action: { kind: 'focus' } },
];

function fuzzyScore(query: string, text: string): number {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (!q) return 1;
  let score = 0;
  let ti = 0;
  let streak = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found === -1) return -1;
    if (found === ti) streak += 1;
    else streak = 1;
    score += 1 + streak * 0.5 + (found === 0 ? 2 : 0);
    ti = found + 1;
  }
  return score;
}

interface CommandPaletteProps {
  store: UiStore;
  onRun: (action: PaletteAction) => void;
}

export function CommandPalette({ store, onRun }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return COMMANDS;
    return COMMANDS.map((c) => ({ c, score: fuzzyScore(q, `${c.label} ${c.hint}`) }))
      .filter((r) => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.c);
  }, [query]);

  useEffect(() => {
    if (store.showPalette) {
      setQuery('');
      setIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [store.showPalette]);

  useEffect(() => setIndex(0), [query]);

  const run = useCallback(
    (cmd: PaletteCommand) => {
      sfx.select();
      store.setShowPalette(false);
      window.setTimeout(() => onRun(cmd.action), 120);
    },
    [onRun, store],
  );

  // Keep active row in view
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  return (
    <AnimatePresence>
      {store.showPalette && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-md"
          onClick={() => store.setShowPalette(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="panel mx-auto mt-[14vh] w-[min(92vw,560px)] overflow-hidden rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input row */}
            <div className="flex items-center gap-3 border-b border-slate-400/10 px-4">
              <Search size={16} className="shrink-0 text-cyan-300/70" strokeWidth={1.75} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setIndex((i) => Math.min(results.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter' && results[index]) {
                    run(results[index]);
                  } else if (e.key === 'Escape') {
                    store.setShowPalette(false);
                  }
                }}
                placeholder="Search JARVIS…"
                className="h-14 flex-1 bg-transparent text-[14px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
                aria-label="Search commands"
              />
              <span className="kbd">esc</span>
            </div>

            {/* Results */}
            <div ref={listRef} className="max-h-[46vh] overflow-y-auto scrollbar p-2">
              {results.length === 0 && (
                <p className="px-3 py-8 text-center text-[13px] text-slate-500">
                  No command matches <span className="text-slate-300">“{query}”</span>
                </p>
              )}
              {results.map((cmd, i) => {
                const Icon = cmd.icon;
                const active = i === index;
                return (
                  <button
                    key={cmd.id}
                    data-active={active}
                    onMouseEnter={() => setIndex(i)}
                    onClick={() => run(cmd)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-100',
                      active ? 'bg-cyan-400/[0.08]' : 'hover:bg-white/[0.03]',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-md border transition-colors',
                        active ? 'border-cyan-300/30 bg-cyan-400/10 text-cyan-200' : 'border-slate-400/10 bg-white/[0.02] text-slate-400',
                      )}
                    >
                      <Icon size={15} strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-[13px] font-medium', active ? 'text-slate-50' : 'text-slate-300')}>
                        {cmd.label}
                      </span>
                      <span className="label block !text-[8px]">{cmd.hint}</span>
                    </span>
                    {cmd.kbd && <span className="kbd">{cmd.kbd}</span>}
                    {active && <span className="font-mono text-[10px] text-cyan-300/70">↵</span>}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-400/10 px-4 py-2.5">
              <span className="label flex items-center gap-3">
                <span className="flex items-center gap-1"><span className="kbd">↑</span><span className="kbd">↓</span> navigate</span>
                <span className="flex items-center gap-1"><span className="kbd">↵</span> select</span>
              </span>
              <span className="font-mono text-[9px] text-slate-600">JARVIS CORE · {COMMANDS.length} COMMANDS</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
