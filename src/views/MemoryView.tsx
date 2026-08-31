import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BrainCircuit, Database, Lock, RefreshCw, Users } from 'lucide-react';
import { GlassPanel } from '../ui/GlassPanel';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface MemoryViewProps {
  pushToast: (t: { title: string; body?: string }) => void;
}

interface MemoryDomain {
  id: string;
  name: string;
  icon: typeof BrainCircuit;
  color: string;
  entries: Array<{ text: string; meta: string; weight: number }>;
}

const DOMAINS: MemoryDomain[] = [
  {
    id: 'preferences',
    name: 'Preferences',
    icon: BrainCircuit,
    color: '#4fe3ff',
    entries: [
      { text: 'Prefers concise briefings before meetings', meta: 'STYLE · 96%', weight: 0.96 },
      { text: 'Coffee: black, single origin — around 9:00 AM', meta: 'ROUTINE · 88%', weight: 0.88 },
      { text: 'Communication style: direct, data-first', meta: 'STYLE · 91%', weight: 0.91 },
    ],
  },
  {
    id: 'projects',
    name: 'Project context',
    icon: Database,
    color: '#8b8cff',
    entries: [
      { text: 'Aurora UI — active workspace, beta scope decision pending', meta: 'ACTIVE · 94%', weight: 0.94 },
      { text: 'Cortex Sync — pipeline stable, 4 tasks open', meta: 'STABLE · 87%', weight: 0.87 },
      { text: 'Helios Research — literature review in progress', meta: 'REVIEW · 76%', weight: 0.76 },
    ],
  },
  {
    id: 'people',
    name: 'People',
    icon: Users,
    color: '#4ade80',
    entries: [
      { text: 'Riya — dinner at Nara, tonight 8:00 PM', meta: 'EVENT · 90%', weight: 0.9 },
      { text: 'Engineering pod — weekly sync, prefers async updates', meta: 'RELATION · 82%', weight: 0.82 },
      { text: 'Review board — 6 confirmed for the product review', meta: 'EVENT · 89%', weight: 0.89 },
    ],
  },
  {
    id: 'learned',
    name: 'Learned behavior',
    icon: RefreshCw,
    color: '#fbbf24',
    entries: [
      { text: 'No meetings before 9:30 AM on Mondays', meta: 'RULE · 93%', weight: 0.93 },
      { text: 'Corridor route preferred when travel is under 25 minutes', meta: 'RULE · 85%', weight: 0.85 },
      { text: 'Onboarding funnel numbers reviewed on Fridays', meta: 'HABIT · 79%', weight: 0.79 },
    ],
  },
];

export function MemoryView({ pushToast }: MemoryViewProps) {
  const [selected, setSelected] = useState<string>('preferences');
  const [syncing, setSyncing] = useState(false);
  const domain = useMemo(() => DOMAINS.find((d) => d.id === selected)!, [selected]);
  const totalEntries = DOMAINS.reduce((n, d) => n + d.entries.length, 0);

  const sync = () => {
    if (syncing) return;
    sfx.send();
    setSyncing(true);
    window.setTimeout(() => {
      setSyncing(false);
      pushToast({ title: 'Memory vault synchronized', body: `${totalEntries} entries re-encrypted and stored.` });
    }, 1800);
  };

  return (
    <div className="scrollbar h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Knowledge</p>
            <h1 className="font-display text-2xl font-medium tracking-tight text-slate-50">Memory</h1>
            <p className="mt-1 text-[13px] text-slate-400">What JARVIS holds about you — and how it weighs it.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="panel-subtle flex items-center gap-2 rounded-lg px-3 py-2">
              <span className="font-mono text-[13px] tabular text-slate-200">{totalEntries}</span>
              <span className="label !text-[7px]">ENTRIES</span>
            </span>
            <span className="panel-subtle flex items-center gap-2 rounded-lg px-3 py-2">
              <Lock size={11} className="text-violet-300/80" />
              <span className="label !text-[7px]">VAULT ENCRYPTED</span>
            </span>
            <button
              onClick={sync}
              className={cn(
                'flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-3 py-2 text-[11px] font-medium text-cyan-200 transition-all hover:bg-cyan-400/20',
                syncing && 'opacity-60',
              )}
            >
              <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'SYNCING' : 'SYNC VAULT'}
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          {/* Knowledge graph */}
          <GlassPanel className="p-5">
            <p className="label mb-4">Knowledge graph</p>
            <svg viewBox="0 0 320 260" className="mx-auto w-full max-w-[320px]">
              <defs>
                <radialGradient id="mem-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(79,227,255,0.14)" />
                  <stop offset="100%" stopColor="transparent" />
                </radialGradient>
              </defs>
              <circle cx="160" cy="130" r="95" fill="url(#mem-glow)" />
              {/* edges */}
              {DOMAINS.map((d, i) => {
                const angle = (i / DOMAINS.length) * Math.PI * 2 - Math.PI / 2;
                const x = 160 + Math.cos(angle) * 78;
                const y = 130 + Math.sin(angle) * 78;
                return (
                  <line
                    key={d.id}
                    x1="160"
                    y1="130"
                    x2={x}
                    y2={y}
                    stroke={selected === d.id ? d.color : 'rgba(148,163,184,0.14)'}
                    strokeWidth="1"
                    strokeDasharray="3 4"
                    className="transition-all duration-500"
                  />
                );
              })}
              {/* domain nodes */}
              {DOMAINS.map((d, i) => {
                const angle = (i / DOMAINS.length) * Math.PI * 2 - Math.PI / 2;
                const x = 160 + Math.cos(angle) * 78;
                const y = 130 + Math.sin(angle) * 78;
                const active = selected === d.id;
                return (
                  <g
                    key={d.id}
                    onClick={() => {
                      sfx.tick();
                      setSelected(d.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={x} cy={y} r={active ? 21 : 16} fill="rgba(10,15,21,0.9)" stroke={active ? d.color : 'rgba(148,163,184,0.2)'} strokeWidth="1" className="transition-all duration-300" />
                    <circle cx={x} cy={y} r={active ? 28 : 23} fill="none" stroke={d.color} strokeOpacity={active ? 0.25 : 0.08} className="transition-all duration-300" />
                    <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill={active ? '#e2e8f0' : '#64748b'} className="transition-colors duration-300">
                      {d.entries.length}
                    </text>
                  </g>
                );
              })}
              {/* core */}
              <circle cx="160" cy="130" r="30" fill="rgba(10,15,21,0.95)" stroke="rgba(79,227,255,0.5)" strokeWidth="1" />
              <circle cx="160" cy="130" r="38" fill="none" stroke="rgba(79,227,255,0.15)" strokeWidth="1" strokeDasharray="2 6" className="animate-dash-spin" style={{ transformOrigin: '160px 130px' }} />
              <text x="160" y="126" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#7dd3fc" fontWeight="600">CORE</text>
              <text x="160" y="139" textAnchor="middle" fontSize="7.5" fontFamily="var(--font-mono)" fill="#64748b">JARVIS</text>
            </svg>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
              Select a domain to inspect its entries.
            </p>
          </GlassPanel>

          {/* Entries */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              {DOMAINS.map((d) => {
                const Icon = d.icon;
                return (
                  <button
                    key={d.id}
                    onClick={() => {
                      sfx.tick();
                      setSelected(d.id);
                    }}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-medium transition-all duration-200',
                      selected === d.id
                        ? 'border-cyan-300/30 bg-cyan-400/[0.08] text-slate-100'
                        : 'border-slate-400/10 bg-white/[0.02] text-slate-500 hover:text-slate-300',
                    )}
                  >
                    <Icon size={12} strokeWidth={1.75} />
                    <span className="hidden sm:inline">{d.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {domain.entries.map((e, i) => (
                <motion.div
                  key={e.text}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.35 }}
                  className="group panel-subtle flex items-center gap-4 rounded-xl px-4 py-3.5 transition-all duration-200 hover:border-slate-400/20"
                >
                  <span className="h-8 w-[3px] shrink-0 rounded-full" style={{ background: domain.color, boxShadow: `0 0 8px ${domain.color}80` }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-relaxed text-slate-200">{e.text}</p>
                    <p className="label mt-1 !text-[8px]">{e.meta}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="font-mono text-[10px] tabular text-slate-400">{(e.weight * 100).toFixed(0)}%</span>
                    <div className="h-[3px] w-14 overflow-hidden rounded-full bg-slate-400/10">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${e.weight * 100}%`, background: domain.color }} />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <p className="label mt-6 !text-[8px] text-slate-600">
              MEMORY WEIGHTS ARE CONTINUOUSLY RECALIBRATED FROM YOUR INTERACTIONS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
