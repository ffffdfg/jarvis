import { motion } from 'motion/react';
import { ArrowUpRight, Bot, ListTodo, Layers } from 'lucide-react';
import { PROJECTS } from '../data/projects';
import { GlassPanel } from '../ui/GlassPanel';
import { StatusDot } from '../ui/StatusDot';
import { MeterBar } from '../ui/MeterBar';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface ProjectsViewProps {
  pushToast: (t: { title: string; body?: string }) => void;
}

const STATUS_TONE = {
  ACTIVE: { tone: 'cyan' as const, text: 'text-cyan-300' },
  STABLE: { tone: 'green' as const, text: 'text-emerald-300' },
  REVIEW: { tone: 'amber' as const, text: 'text-amber-300' },
};

export function ProjectsView({ pushToast }: ProjectsViewProps) {
  return (
    <div className="scrollbar h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Workspace</p>
            <h1 className="font-display text-2xl font-medium tracking-tight text-slate-50">Projects</h1>
            <p className="mt-1 text-[13px] text-slate-400">Active initiatives JARVIS is tracking.</p>
          </div>
          <button
            onClick={() => {
              sfx.select();
              pushToast({ title: 'Workspace scan', body: '3 projects synchronized with latest context.' });
            }}
            className="flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-3.5 py-2 text-[11.5px] font-medium text-cyan-200 transition-all hover:bg-cyan-400/20"
          >
            <Layers size={13} /> SCAN WORKSPACE
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {PROJECTS.map((p, i) => {
            const status = STATUS_TONE[p.status];
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.45, ease: 'easeOut' }}
              >
                <GlassPanel
                  className="group relative cursor-pointer overflow-hidden rounded-xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/20 hover:shadow-[0_14px_36px_-16px_rgba(79,227,255,0.3)]"
                  onClick={() => {
                    sfx.select();
                    pushToast({ title: `${p.name}`, body: 'Workspace opened. Context loaded.' });
                  }}
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.16em] text-slate-500">{p.domain}</p>
                      <h3 className="mt-1 font-display text-[16px] font-medium tracking-wide text-slate-100">{p.name}</h3>
                    </div>
                    <span className="flex items-center gap-1.5">
                      <StatusDot tone={status.tone} size={5} />
                      <span className={cn('font-mono text-[9px] tracking-[0.14em]', status.text)}>{p.status}</span>
                    </span>
                  </div>

                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="label !text-[8px]">COMPLETION</span>
                    <span className="font-mono text-[11px] tabular text-slate-200">{p.progress}%</span>
                  </div>
                  <MeterBar value={p.progress / 100} />

                  <div className="mt-5 flex items-center justify-between border-t border-slate-400/[0.07] pt-4">
                    <span className="flex items-center gap-4">
                      <span className="flex items-center gap-1.5 text-slate-400">
                        <ListTodo size={12} strokeWidth={1.75} />
                        <span className="font-mono text-[10px] tabular">{p.tasks}</span>
                      </span>
                      <span className="flex items-center gap-1.5 text-slate-400">
                        <Bot size={12} strokeWidth={1.75} />
                        <span className="font-mono text-[10px] tabular">{p.agents}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="label !text-[8px] text-slate-600">{p.updated}</span>
                      <ArrowUpRight
                        size={13}
                        className="text-slate-600 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan-300"
                      />
                    </span>
                  </div>
                </GlassPanel>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <GlassPanel className="rounded-xl p-5">
            <p className="label mb-3">Agent workload</p>
            <div className="space-y-3">
              {[
                { name: 'ANALYST-01', focus: 'Aurora UI · analytics', load: 72 },
                { name: 'BUILDER-02', focus: 'Cortex Sync · pipeline', load: 48 },
                { name: 'SENTINEL-03', focus: 'Security · vault', load: 21 },
              ].map((a) => (
                <div key={a.name} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 font-mono text-[9.5px] text-slate-400">{a.name}</span>
                  <span className="hidden min-w-0 flex-1 truncate text-[11px] text-slate-500 sm:block">{a.focus}</span>
                  <div className="w-24 shrink-0">
                    <MeterBar value={a.load / 100} height={3} />
                  </div>
                  <span className="w-8 shrink-0 text-right font-mono text-[9px] tabular text-slate-400">{a.load}%</span>
                </div>
              ))}
            </div>
          </GlassPanel>
          <GlassPanel className="rounded-xl p-5">
            <p className="label mb-3">Shared context</p>
            <p className="text-[12.5px] leading-relaxed text-slate-300">
              All three workspaces share a unified context graph — <span className="text-cyan-200">23 documents</span>,{' '}
              <span className="text-cyan-200">31 memories</span> and one pending decision: the beta scope for Aurora UI.
            </p>
            <button
              onClick={() => {
                sfx.tick();
                pushToast({ title: 'Context graph', body: 'Full graph is available in Memory explorer.' });
              }}
              className="mt-4 rounded-lg border border-slate-400/15 px-3 py-1.5 text-[11px] text-slate-400 transition-colors hover:border-cyan-300/30 hover:text-cyan-200"
            >
              OPEN IN MEMORY
            </button>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
