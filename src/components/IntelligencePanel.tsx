import { AnimatePresence, motion } from 'motion/react';
import { BrainCircuit, CalendarDays, CheckSquare, ChevronRight, ShieldCheck, Activity as ActivityIcon, Cpu } from 'lucide-react';
import type { UiStore } from '../state/store';
import type { Telemetry } from '../hooks/useTelemetry';
import { CALENDAR_EVENTS } from '../data/calendar';
import { TASKS } from '../data/tasks';
import { ACTIVITY } from '../data/projects';
import { minutesToMeeting, meetingStartLabel } from '../lib/simTime';
import { timeAgo } from '../lib/utils';
import { Gauge } from '../ui/Gauge';
import { StatusDot } from '../ui/StatusDot';
import { cn } from '../lib/utils';

interface IntelligencePanelProps {
  store: UiStore;
  telemetry: Telemetry;
}

export function IntelligencePanel({ store, telemetry }: IntelligencePanelProps) {
  const open = store.showIntel;
  const openTasks = TASKS.filter((t) => t.status !== 'done').slice(0, 3);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 296, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 36 }}
          className="relative z-20 hidden shrink-0 overflow-hidden border-l border-slate-400/[0.07] bg-[#070a0f]/60 backdrop-blur-xl md:block"
          aria-label="Intelligence panel"
        >
          <div className="scrollbar h-full w-[296px] overflow-y-auto px-4 py-5">
            {/* System status */}
            <section>
              <SectionTitle icon={Cpu} label="System status" />
              <div className="panel-subtle rounded-xl p-3.5">
                <div className="flex items-center justify-around">
                  <Gauge value={telemetry.cpu} size={66} label={`${telemetry.cpu}`} sublabel="CPU" />
                  <Gauge value={telemetry.mem} size={66} label={`${telemetry.mem}`} sublabel="MEMORY" />
                </div>
                <div className="mt-3 space-y-2.5">
                  <StatusRow label="Network" value="STABLE" tone="green" />
                  <StatusRow label="Security" value="SECURE" tone="violet" />
                  <StatusRow label="AI processor" value="READY" tone="cyan" />
                </div>
              </div>
            </section>

            {/* Today */}
            <section className="mt-6">
              <SectionTitle icon={CalendarDays} label="Today" right={
                <span className="font-mono text-[9px] text-cyan-300/70">IN {minutesToMeeting()} MIN</span>
              } />
              <div className="panel-subtle rounded-xl p-2">
                {CALENDAR_EVENTS.map((e, i) => (
                  <button
                    key={e.id}
                    onClick={() => store.setView('home')}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-white/[0.03]',
                      i === 0 && 'bg-cyan-400/[0.05]',
                    )}
                  >
                    <span className={cn('h-8 w-[3px] shrink-0 rounded-full', i === 0 ? 'bg-cyan-300 shadow-[0_0_8px_rgba(79,227,255,0.7)]' : 'bg-slate-500/40')} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[12.5px] font-medium', i === 0 ? 'text-slate-100' : 'text-slate-300')}>{e.title}</span>
                      <span className="label block !text-[8px]">
                        {e.time} — {e.end}
                        {e.location ? ` · ${e.location}` : ''}
                      </span>
                    </span>
                    {i === 0 && <StatusDot tone="cyan" size={5} />}
                  </button>
                ))}
              </div>
            </section>

            {/* Tasks */}
            <section className="mt-6">
              <SectionTitle
                icon={CheckSquare}
                label="Tasks"
                right={
                  <button onClick={() => store.setView('tasks')} className="flex items-center gap-0.5 text-[10px] text-slate-500 transition-colors hover:text-cyan-300">
                    ALL <ChevronRight size={11} />
                  </button>
                }
              />
              <div className="panel-subtle rounded-xl p-2">
                {openTasks.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-white/[0.03]">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        t.priority === 'high' ? 'bg-rose-400' : t.priority === 'medium' ? 'bg-amber-300' : 'bg-slate-400',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] text-slate-200">{t.title}</p>
                      <p className="label !text-[8px]">{t.tag} · {t.due}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent AI activity */}
            <section className="mt-6">
              <SectionTitle icon={ActivityIcon} label="AI activity" />
              <div className="panel-subtle rounded-xl p-2">
                {ACTIVITY.slice(0, 3).map((a) => (
                  <div key={a.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-white/[0.03]">
                    <StatusDot tone="cyan" size={4} pulse={false} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] text-slate-300">{a.text}</p>
                      <p className="label !text-[8px]">{a.meta} · {timeAgo(a.time)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Context */}
            <section className="mt-6">
              <SectionTitle icon={BrainCircuit} label="Active context" />
              <div className="panel-subtle rounded-xl p-3.5">
                <p className="mb-2.5 text-[12px] leading-relaxed text-slate-300">
                  Preparing the <span className="text-cyan-200">{meetingStartLabel()} product review</span>. Workspace: <span className="text-slate-100">Aurora UI</span>.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['BRIEFING READY', '3 WORKSPACES', '31 MEMORIES', 'VAULT SYNCED'].map((chip) => (
                    <span key={chip} className="rounded-md border border-slate-400/10 bg-white/[0.02] px-2 py-1 font-mono text-[8.5px] tracking-[0.12em] text-slate-500">
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <p className="mt-8 flex items-center justify-center gap-2 pb-2">
              <ShieldCheck size={11} className="text-violet-300/60" />
              <span className="label !text-[8px] text-slate-600">CONTEXT ENCRYPTED · SESSION 88F2</span>
            </p>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function SectionTitle({ icon: Icon, label, right }: { icon: typeof Cpu; label: string; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between px-1">
      <span className="label-bright flex items-center gap-2">
        <Icon size={12} className="text-slate-500" />
        {label}
      </span>
      {right}
    </div>
  );
}

function StatusRow({ label, value, tone }: { label: string; value: string; tone: 'green' | 'violet' | 'cyan' }) {
  return (
    <div className="flex items-center justify-between px-1">
      <span className="label !text-[9px]">{label}</span>
      <span className="flex items-center gap-2">
        <span
          className={cn(
            'font-mono text-[10px] tracking-[0.1em]',
            tone === 'green' ? 'text-emerald-300/80' : tone === 'violet' ? 'text-violet-300/80' : 'text-cyan-300/80',
          )}
        >
          {value}
        </span>
        <StatusDot tone={tone} size={4} pulse={false} />
      </span>
    </div>
  );
}
