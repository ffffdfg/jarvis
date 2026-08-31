import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, Crosshair, X } from 'lucide-react';
import type { AiMode, UiStore } from '../state/store';
import type { VoiceResult } from '../hooks/useVoice';
import type { Telemetry } from '../hooks/useTelemetry';
import { AiOrb } from '../components/AiOrb';
import { QuickActions } from '../components/QuickActions';
import { VoiceInput } from '../components/VoiceInput';
import { GlassPanel } from '../ui/GlassPanel';
import { StatusDot } from '../ui/StatusDot';
import { ACTIVITY } from '../data/projects';
import { USER } from '../data/identity';
import { SYSTEM_INFO } from '../data/identity';
import { useClock } from '../hooks/useInterval';
import { formatDateLong, greetingForHour, timeAgo } from '../lib/utils';
import { meetingStartLabel, minutesToMeeting } from '../lib/simTime';
import { cn } from '../lib/utils';

const MODE_LABEL: Record<AiMode, { text: string; tone: 'cyan' | 'violet' | 'green' }> = {
  idle: { text: 'AI CORE ACTIVE', tone: 'green' },
  listening: { text: 'LISTENING', tone: 'cyan' },
  thinking: { text: 'PROCESSING REQUEST', tone: 'violet' },
  speaking: { text: 'JARVIS IS SPEAKING', tone: 'cyan' },
  processing: { text: 'COMPILING', tone: 'violet' },
};

interface HomeViewProps {
  store: UiStore;
  voice: VoiceResult;
  telemetry: Telemetry;
  onAsk: (text: string) => void;
  onQuick: (id: string) => void;
  expandCore: boolean;
  setExpandCore: (v: boolean) => void;
}

export function HomeView({ store, voice, telemetry, onAsk, onQuick, expandCore, setExpandCore }: HomeViewProps) {
  const now = useClock(1000);
  const hour = now.getHours();
  const label = MODE_LABEL[store.mode];

  // Ambient fake coordinates — drift with the clock
  const lat = 37.7749 + Math.sin(now.getTime() / 40000) * 0.0012;
  const lon = -122.4194 + Math.cos(now.getTime() / 46000) * 0.0012;

  return (
    <div className="relative h-full overflow-y-auto scrollbar overflow-x-hidden">
      {/* Side ambient cards (extra-wide screens only) */}
      <aside className="absolute left-8 top-1/2 z-10 hidden w-64 -translate-y-1/2 2xl:block">
        <AmbientCard title="Recent activity">
          {ACTIVITY.slice(0, 4).map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2">
              <StatusDot tone="cyan" size={4} pulse={false} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] text-slate-300">{a.text}</p>
                <p className="label !text-[8px]">{a.meta} · {timeAgo(a.time)}</p>
              </div>
            </li>
          ))}
        </AmbientCard>
      </aside>

      <aside className="absolute right-8 top-1/2 z-10 hidden w-64 -translate-y-1/2 2xl:block">
        <AmbientCard title="System status">
          <TelemetryRow label="CPU" value={telemetry.cpu} />
          <TelemetryRow label="MEMORY" value={telemetry.mem} />
          <TelemetryRow label="NETWORK" value={telemetry.net} tone="green" />
          <TelemetryRow label="SECURITY" value={97} tone="violet" />
        </AmbientCard>
      </aside>

      {/* Center composition */}
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center px-4 pb-16 pt-10">
        <div className="m-auto flex w-full flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="mb-6 flex items-center gap-2.5"
        >
          <StatusDot tone="green" size={5} />
          <span className="label">System online</span>
          <span className="h-3 w-px bg-slate-500/30" />
          <span className="label">{formatDateLong(now)}</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.22, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <AiOrb mode={store.mode} meter={voice.meter} onActivate={() => setExpandCore(true)} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          className="mt-7 flex items-center gap-2"
        >
          <StatusDot tone={label.tone} size={5} />
          <span
            className={cn(
              'font-mono text-[10px] tracking-[0.28em]',
              label.tone === 'green' ? 'text-emerald-300/80' : label.tone === 'violet' ? 'text-violet-300' : 'text-cyan-300',
            )}
          >
            {label.text}
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.68, duration: 0.55 }}
          className="mt-5 text-center font-display text-[26px] font-medium leading-tight tracking-tight text-slate-50 text-glow md:text-[34px]"
        >
          Good {greetingForHour(hour)}, {USER.name}.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.78, duration: 0.55 }}
          className="mt-1.5 text-[14px] text-slate-400 md:text-[15px]"
        >
          How can I assist you today?
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.55 }}
          className="mt-9 flex w-full justify-center"
        >
          <VoiceInput mode={store.mode} voice={voice} onSubmit={onAsk} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.02, duration: 0.55 }}
          className="mt-7"
        >
          <QuickActions onAction={onQuick} />
        </motion.div>
        </div>
      </div>

      {/* Bottom ambient chips */}
      <div className="pointer-events-none absolute inset-x-6 bottom-5 hidden items-center justify-between md:flex">
        <span className="flex items-center gap-2.5 font-mono text-[9.5px] tracking-[0.12em] text-slate-500">
          <CalendarClock size={11} className="text-cyan-300/50" />
          <span className="label !text-[9px] text-slate-500">NEXT</span>
          PRODUCT REVIEW · {meetingStartLabel()} · IN {minutesToMeeting()} MIN
        </span>
        <span className="flex items-center gap-2.5 font-mono text-[9.5px] tracking-[0.12em] text-slate-600">
          <Crosshair size={11} className="text-slate-600" />
          LAT {lat.toFixed(4)} · LON {lon.toFixed(4)}
          <span className="text-slate-700">·</span>
          NODE US-WEST-2
        </span>
      </div>

      {/* Expanded core overlay */}
      <AnimatePresence>
        {expandCore && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/75 backdrop-blur-2xl"
            onClick={() => setExpandCore(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative"
            >
              <AiOrb
                mode={store.mode}
                meter={voice.meter}
                className="h-[min(80vmin,560px)] w-[min(80vmin,560px)]"
                chips={[
                  { label: 'CORE · NOMINAL', className: '-left-4 top-[8%]' },
                  { label: 'UPTIME 36:42:11', className: '-right-6 top-[20%]', delay: 1.2 },
                  { label: 'ACL 96.4%', className: '-left-6 bottom-[18%]', delay: 2.1 },
                  { label: 'PWR 98.2%', className: '-right-4 bottom-[8%]', delay: 0.6 },
                ]}
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-8 flex flex-col items-center gap-4"
            >
              <p className="font-display text-sm tracking-[0.4em] text-slate-300">
                NEURAL CORE <span className="ml-2 font-mono text-[10px] text-slate-500">v{SYSTEM_INFO.version}</span>
              </p>
              <div className="flex gap-6">
                <OverlayStat label="CPU" value={`${telemetry.cpu}%`} />
                <OverlayStat label="MEMORY" value={`${telemetry.mem}%`} />
                <OverlayStat label="NETWORK" value="STABLE" />
                <OverlayStat label="SECURITY" value="SECURE" />
              </div>
              <p className="label !text-[8px] text-slate-600">TAP ANYWHERE TO DISMISS</p>
            </motion.div>
            <button
              onClick={() => setExpandCore(false)}
              aria-label="Close"
              className="absolute right-6 top-6 grid h-10 w-10 place-items-center rounded-full border border-slate-400/15 bg-white/[0.03] text-slate-400 transition-colors hover:border-cyan-300/30 hover:text-slate-200"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AmbientCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <GlassPanel className="rounded-xl p-4">
      <p className="label mb-2">{title}</p>
      <ul className="divide-y divide-slate-400/[0.05]">{children}</ul>
    </GlassPanel>
  );
}

function TelemetryRow({ label, value, tone = 'cyan' }: { label: string; value: number; tone?: 'cyan' | 'green' | 'violet' }) {
  const color =
    tone === 'green' ? 'rgba(52,211,153,0.7)' : tone === 'violet' ? 'rgba(139,140,255,0.7)' : 'rgba(79,227,255,0.7)';
  return (
    <li className="py-2">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label !text-[8px]">{label}</span>
        <span className="font-mono text-[10px] tabular text-slate-300">{value}%</span>
      </div>
      <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-400/10">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${value}%`, background: color, boxShadow: `0 0 8px ${color}` }}
        />
      </div>
    </li>
  );
}

function OverlayStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="font-mono text-[11px] text-slate-300">{value}</span>
      <span className="label !text-[7px]">{label}</span>
    </div>
  );
}
