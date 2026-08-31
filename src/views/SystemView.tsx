import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Cpu, Database, Gauge as GaugeIcon, Lock, Network, RefreshCw, ShieldCheck, Thermometer } from 'lucide-react';
import type { Telemetry } from '../hooks/useTelemetry';
import { GlassPanel } from '../ui/GlassPanel';
import { Gauge } from '../ui/Gauge';
import { StatusDot } from '../ui/StatusDot';
import { MeterBar } from '../ui/MeterBar';
import { useInterval } from '../hooks/useInterval';
import { SYSTEM_INFO } from '../data/identity';
import { formatDuration, timeAgo } from '../lib/utils';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface SystemViewProps {
  telemetry: Telemetry;
  pushToast: (t: { title: string; body?: string }) => void;
}

interface LogLine {
  id: number;
  t: string;
  level: 'OK' | 'INFO' | 'WARN';
  msg: string;
}

const LOG_POOL: Array<{ level: LogLine['level']; msg: string }> = [
  { level: 'OK', msg: 'heartbeat · core loop nominal' },
  { level: 'OK', msg: 'memory pager · 0 faults' },
  { level: 'INFO', msg: 'context swap · session 88F2' },
  { level: 'OK', msg: 'encryption layer · integrity ok' },
  { level: 'INFO', msg: 'sensor fusion · 14 channels' },
  { level: 'OK', msg: 'scheduler · 6 tasks dispatched' },
  { level: 'INFO', msg: 'sync daemon · devices aligned' },
  { level: 'WARN', msg: 'thermal delta +0.4°C · within norm' },
  { level: 'OK', msg: 'vault · snapshot stored' },
  { level: 'INFO', msg: 'speech model · cache warmed' },
];

const EVENT_LOG = [
  { t: 'TODAY · 08:02', msg: 'System boot — Aurora Core v4.2.1', level: 'OK' as const },
  { t: 'TODAY · 07:58', msg: 'All devices synchronized (4 nodes)', level: 'INFO' as const },
  { t: 'TODAY · 07:12', msg: 'Vault integrity check passed', level: 'OK' as const },
  { t: 'YESTERDAY · 22:41', msg: 'Memory snapshot archived', level: 'INFO' as const },
  { t: 'YESTERDAY · 18:05', msg: 'Security patch auto-applied', level: 'OK' as const },
];

export function SystemView({ telemetry, pushToast }: SystemViewProps) {
  const [logs, setLogs] = useState<LogLine[]>(() =>
    LOG_POOL.slice(0, 4).map((l, i) => ({ ...l, id: i, t: new Date().toLocaleTimeString('en-US', { hour12: false }) })),
  );
  const [diag, setDiag] = useState<null | number>(null);
  const [uptime, setUptime] = useState(() => Date.now() - SYSTEM_INFO.uptimeStart);
  const idRef = useRef(10);

  useInterval(() => setUptime(Date.now() - SYSTEM_INFO.uptimeStart), 1000);

  useInterval(() => {
    const line = LOG_POOL[Math.floor(Math.random() * LOG_POOL.length)];
    setLogs((prev) =>
      [
        { ...line, id: idRef.current++, t: new Date().toLocaleTimeString('en-US', { hour12: false }) },
        ...prev,
      ].slice(0, 30),
    );
  }, 5200);

  const runDiagnostics = () => {
    if (diag !== null) return;
    sfx.send();
    setDiag(0);
  };

  useEffect(() => {
    if (diag === null) return;
    if (diag >= 100) {
      const h = window.setTimeout(() => {
        setDiag(null);
        pushToast({ title: 'Diagnostics complete', body: 'All subsystems nominal. No anomalies detected.' });
      }, 400);
      return () => window.clearTimeout(h);
    }
    const h = window.setTimeout(() => setDiag((d) => (d === null ? null : d + 14)), 320);
    return () => window.clearTimeout(h);
  }, [diag, pushToast]);

  return (
    <div className="scrollbar h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Telemetry</p>
            <h1 className="font-display text-2xl font-medium tracking-tight text-slate-50">System</h1>
            <p className="mt-1 text-[13px] text-slate-400">Core diagnostics and live telemetry.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="panel-subtle flex items-center gap-2 rounded-lg px-3 py-2">
              <span className="font-mono text-[12px] tabular text-slate-200">{formatDuration(Math.floor(uptime / 1000))}</span>
              <span className="label !text-[7px]">UPTIME</span>
            </span>
            <span className="panel-subtle flex items-center gap-2 rounded-lg px-3 py-2">
              <span className="font-mono text-[10px] text-slate-300">{SYSTEM_INFO.build}</span>
              <span className="label !text-[7px]">BUILD</span>
            </span>
            <button
              onClick={runDiagnostics}
              disabled={diag !== null}
              className={cn(
                'flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-3 py-2 text-[11px] font-medium text-cyan-200 transition-all hover:bg-cyan-400/20',
                diag !== null && 'opacity-70',
              )}
            >
              <Activity size={12} className={diag !== null ? 'animate-pulse' : ''} />
              {diag !== null ? `SCANNING ${diag}%` : 'RUN DIAGNOSTICS'}
            </button>
          </div>
        </div>

        {diag !== null && (
          <div className="mb-6">
            <div className="mb-1.5 flex justify-between">
              <span className="label !text-[9px] text-cyan-300/80">DIAGNOSTIC SWEEP IN PROGRESS</span>
              <span className="font-mono text-[10px] tabular text-cyan-300">{diag}%</span>
            </div>
            <MeterBar value={diag / 100} />
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Compute */}
          <GlassPanel className="p-5">
            <PanelTitle icon={Cpu} label="Compute" />
            <div className="flex items-center gap-5">
              <Gauge value={telemetry.cpu} size={104} stroke={5} label={`${telemetry.cpu}%`} sublabel="LOAD" />
              <div className="flex-1 space-y-2">
                {[
                  { name: 'core 0', v: Math.min(100, telemetry.cpu + 6) },
                  { name: 'core 1', v: Math.max(4, telemetry.cpu - 14) },
                  { name: 'core 2', v: telemetry.cpu },
                  { name: 'core 3', v: Math.min(100, telemetry.cpu + 22) },
                ].map((c) => (
                  <div key={c.name} className="flex items-center gap-3">
                    <span className="label w-12 shrink-0 !text-[8px]">{c.name}</span>
                    <MeterBar value={c.v / 100} height={3} />
                    <span className="w-8 shrink-0 text-right font-mono text-[9px] tabular text-slate-400">{c.v}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-400/[0.07] pt-3">
              <span className="label !text-[8px]">THERMAL</span>
              <span className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
                <Thermometer size={11} className="text-amber-300/70" />
                {telemetry.temp}.2°C <span className="text-slate-600">· NOMINAL</span>
              </span>
            </div>
          </GlassPanel>

          {/* Memory */}
          <GlassPanel className="p-5">
            <PanelTitle icon={Database} label="Memory" />
            <div className="flex items-center gap-5">
              <Gauge value={telemetry.mem} size={104} stroke={5} label={`${telemetry.mem}%`} sublabel="USED" color="rgba(139,140,255,0.9)" />
              <div className="flex-1 space-y-2.5">
                {[
                  { name: 'MODEL WEIGHTS', v: 42, c: 'rgba(139,140,255,0.75)' },
                  { name: 'CONTEXT', v: 9, c: 'rgba(79,227,255,0.75)' },
                  { name: 'CACHE', v: 10, c: 'rgba(52,211,153,0.7)' },
                ].map((m) => (
                  <div key={m.name} className="flex items-center gap-3">
                    <span className="label w-24 shrink-0 !text-[8px]">{m.name}</span>
                    <MeterBar value={m.v / 100} height={3} color={m.c} />
                    <span className="w-8 shrink-0 text-right font-mono text-[9px] tabular text-slate-400">{m.v}%</span>
                  </div>
                ))}
                <p className="label pt-1 !text-[8px] text-slate-600">128 GB UNIFIED · ECC</p>
              </div>
            </div>
          </GlassPanel>

          {/* Network */}
          <GlassPanel className="p-5">
            <PanelTitle icon={Network} label="Network" />
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'DOWN', value: '942', unit: 'MBPS', tone: 'text-cyan-300' },
                { label: 'UP', value: '318', unit: 'MBPS', tone: 'text-slate-200' },
                { label: 'LATENCY', value: '12', unit: 'MS', tone: 'text-emerald-300' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-slate-400/10 bg-white/[0.02] px-3 py-3.5 text-center">
                  <p className={cn('font-mono text-[16px] tabular', s.tone)}>{s.value}</p>
                  <p className="label mt-1 !text-[7px]">{s.unit}</p>
                  <p className="label mt-0.5 !text-[7px] text-slate-600">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-400/[0.07] pt-3">
              <span className="label !text-[8px]">CHANNEL</span>
              <span className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                QUANTUM-MESH <StatusDot tone="green" size={4} /> ENCRYPTED
              </span>
            </div>
          </GlassPanel>

          {/* Security */}
          <GlassPanel className="p-5">
            <PanelTitle icon={Lock} label="Security" />
            <div className="space-y-3">
              {[
                { label: 'VAULT', value: 'ENCRYPTED · AES-256', ok: true },
                { label: 'AUTHENTICATION', value: 'BIOMETRIC + TOKEN', ok: true },
                { label: 'THREAT LEVEL', value: 'LOW', ok: true },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between rounded-lg border border-slate-400/10 bg-white/[0.02] px-3.5 py-2.5">
                  <span className="label !text-[8px]">{r.label}</span>
                  <span className="flex items-center gap-2 font-mono text-[10px] text-slate-300">
                    {r.value} <StatusDot tone={r.ok ? 'green' : 'red'} size={4} />
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-slate-400/[0.07] pt-3">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={12} className="text-violet-300/80" />
                  <span className="label !text-[8px]">PERIMETER</span>
                </span>
                <span className="font-mono text-[10px] text-emerald-300/80">0 INTRUSIONS · 30 DAYS</span>
              </div>
            </div>
          </GlassPanel>
        </div>

        {/* Logs */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <GlassPanel className="p-5">
            <PanelTitle icon={Activity} label="Live log stream" right={<StatusDot tone="cyan" size={5} />} />
            <div className="scrollbar max-h-64 space-y-1 overflow-y-auto font-mono text-[10.5px] leading-relaxed">
              {logs.map((l) => (
                <motion.div key={l.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2.5">
                  <span className="shrink-0 text-slate-600">{l.t}</span>
                  <span
                    className={cn(
                      'shrink-0 font-semibold',
                      l.level === 'OK' ? 'text-emerald-300/80' : l.level === 'INFO' ? 'text-cyan-300/80' : 'text-amber-300/80',
                    )}
                  >
                    {l.level.padEnd(4, ' ')}
                  </span>
                  <span className="text-slate-400">{l.msg}</span>
                </motion.div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel className="p-5">
            <PanelTitle icon={GaugeIcon} label="Event log" />
            <div className="space-y-1">
              {EVENT_LOG.map((e) => (
                <div key={e.msg} className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.02]">
                  <StatusDot tone={e.level === 'OK' ? 'green' : 'cyan'} size={4} pulse={false} />
                  <span className="flex-1 text-[12px] text-slate-300">{e.msg}</span>
                  <span className="label shrink-0 !text-[8px]">{e.t}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => {
                sfx.tick();
                pushToast({ title: 'Session archive', body: 'Full audit trail exported to the vault.' });
              }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-400/10 py-2 text-[11px] text-slate-500 transition-colors hover:border-cyan-300/25 hover:text-cyan-200"
            >
              <RefreshCw size={11} /> EXPORT SESSION ARCHIVE
            </button>
          </GlassPanel>
        </div>

        <p className="mt-8 pb-4 text-center">
          <span className="label !text-[8px] text-slate-600">
            LAST SYNC {timeAgo(Date.now() - 9 * 60_000).toUpperCase()} · NODE US-WEST-2 · ALL SUBSYSTEMS NOMINAL
          </span>
        </p>
      </div>
    </div>
  );
}

function PanelTitle({ icon: Icon, label, right }: { icon: typeof Cpu; label: string; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <span className="label-bright flex items-center gap-2">
        <Icon size={12} className="text-slate-500" />
        {label}
      </span>
      {right}
    </div>
  );
}
