import { AudioLines, BrainCircuit, Database, Monitor, Palette, ShieldCheck, Volume2 } from 'lucide-react';
import type { UiStore } from '../state/store';
import { GlassPanel } from '../ui/GlassPanel';
import { Toggle } from '../ui/Toggle';
import { StatusDot } from '../ui/StatusDot';
import { SYSTEM_INFO, USER } from '../data/identity';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface SettingsViewProps {
  store: UiStore;
  pushToast: (t: { title: string; body?: string }) => void;
}

const ACCENTS = [
  { id: 'cyan', c: '#4fe3ff', name: 'CYAN' },
  { id: 'violet', c: '#8b8cff', name: 'VIOLET' },
  { id: 'emerald', c: '#4ade80', name: 'EMERALD' },
];

export function SettingsView({ store, pushToast }: SettingsViewProps) {
  const { settings, updateSettings } = store;

  return (
    <div className="scrollbar h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl px-5 py-8 md:px-8">
        <div className="mb-8">
          <p className="label mb-2">Configuration</p>
          <h1 className="font-display text-2xl font-medium tracking-tight text-slate-50">Settings</h1>
          <p className="mt-1 text-[13px] text-slate-400">Tune the core to your preference.</p>
        </div>

        <div className="space-y-5">
          {/* Appearance */}
          <GlassPanel className="p-5">
            <SectionTitle icon={Palette} title="Appearance" desc="Visual identity of the interface" />
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="label mb-3">Accent signature</p>
                <div className="flex items-center gap-3">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        sfx.tick();
                        updateSettings({ accent: a.id });
                      }}
                      aria-label={`Accent ${a.name}`}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-xl border px-4 py-3 transition-all duration-200',
                        settings.accent === a.id
                          ? 'border-cyan-300/30 bg-cyan-400/[0.06]'
                          : 'border-slate-400/10 bg-white/[0.02] hover:border-slate-400/25',
                      )}
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-white/20"
                        style={{ background: `${a.c}2e`, boxShadow: `inset 0 0 0 4px ${a.c}66, 0 0 14px ${a.c}55` }}
                      />
                      <span className="font-mono text-[8px] tracking-[0.14em] text-slate-400">{a.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="label mb-3">Display</p>
                <div className="space-y-1">
                  <SettingRow
                    label="Status indicators"
                    desc="System pills in the top bar"
                    control={<Toggle checked={settings.statusPill} onChange={(v) => updateSettings({ statusPill: v })} label="Status indicators" />}
                  />
                  <SettingRow
                    label="Intelligence panel"
                    desc="Contextual right sidebar"
                    control={<Toggle checked={store.showIntel} onChange={(v) => store.setShowIntel(v)} label="Intelligence panel" />}
                  />
                  <SettingRow
                    label="Theme"
                    desc="Deep space — the only correct choice"
                    control={<span className="font-mono text-[9px] tracking-[0.14em] text-slate-500">DARK · LOCKED</span>}
                  />
                </div>
              </div>
            </div>
          </GlassPanel>

          {/* Voice & sound */}
          <GlassPanel className="p-5">
            <SectionTitle icon={AudioLines} title="Voice & sound" desc="How JARVIS speaks to you" />
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1">
                <SettingRow
                  label="Interface sounds"
                  desc="Subtle feedback tones"
                  control={
                    <Toggle
                      checked={settings.sound === 'on'}
                      onChange={(v) => {
                        updateSettings({ sound: v ? 'on' : 'off' });
                        if (!v) sfx.toggleOff();
                      }}
                      label="Interface sounds"
                    />
                  }
                />
                <SettingRow
                  label="Spoken responses"
                  desc="JARVIS reads replies aloud"
                  control={<Toggle checked={settings.tts} onChange={(v) => updateSettings({ tts: v })} label="Spoken responses" />}
                />
                <SettingRow
                  label="Voice profile"
                  desc="Synthetic vocal signature"
                  control={
                    <button
                      onClick={() => {
                        sfx.tick();
                        pushToast({ title: 'Voice profile', body: 'NOVA-7 selected. Calibrated to your environment.' });
                      }}
                      className="flex items-center gap-2 rounded-md border border-slate-400/15 px-2.5 py-1.5 font-mono text-[9.5px] text-slate-300 transition-colors hover:border-cyan-300/30"
                    >
                      NOVA-7 · EN
                    </button>
                  }
                />
              </div>
              <div>
                <p className="label mb-3">Input sensitivity</p>
                <div className="rounded-xl border border-slate-400/10 bg-white/[0.02] p-4">
                  <div className="mb-2 flex justify-between">
                    <span className="font-mono text-[9px] text-slate-400">VOICE CAPTURE</span>
                    <span className="font-mono text-[9px] text-cyan-300">72%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    defaultValue={72}
                    className="w-full accent-cyan-400"
                    aria-label="Voice capture sensitivity"
                  />
                  <p className="label mt-3 !text-[8px] text-slate-600">CALIBRATED FOR 2.4M AMBIENT NOISE</p>
                </div>
              </div>
            </div>
          </GlassPanel>

          {/* System */}
          <GlassPanel className="p-5">
            <SectionTitle icon={Monitor} title="System" desc="Core behavior" />
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1">
                <SettingRow
                  label="Boot sequence"
                  desc="Cinematic startup on launch"
                  control={
                    <Toggle
                      checked={settings.bootSequence}
                      onChange={(v) => {
                        updateSettings({ bootSequence: v });
                        pushToast({ title: v ? 'Boot sequence enabled' : 'Boot sequence disabled', body: 'Applied on next launch.' });
                      }}
                      label="Boot sequence"
                    />
                  }
                />
                <SettingRow
                  label="Ambient motion"
                  desc="Background drift and particles"
                  control={
                    <Toggle
                      checked={settings.ambientMotion}
                      onChange={(v) => {
                        updateSettings({ ambientMotion: v });
                        pushToast({ title: v ? 'Ambient motion enabled' : 'Ambient motion reduced' });
                      }}
                      label="Ambient motion"
                    />
                  }
                />
              </div>
              <div className="space-y-1">
                <SettingRow
                  label="Update channel"
                  desc="Aurora Core releases"
                  control={<span className="font-mono text-[9px] tracking-[0.14em] text-emerald-300/80">STABLE</span>}
                />
                <SettingRow
                  label="Auto-diagnostics"
                  desc="Weekly integrity sweep"
                  control={<Toggle checked onChange={() => pushToast({ title: 'Auto-diagnostics', body: 'Scheduled sweep every Monday, 03:00.' })} label="Auto-diagnostics" />}
                />
              </div>
            </div>
          </GlassPanel>

          {/* Data */}
          <GlassPanel className="p-5">
            <SectionTitle icon={BrainCircuit} title="Data & memory" desc="Everything stays yours" />
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1">
                <SettingRow
                  label="Memory retention"
                  desc="31 entries · 4 domains"
                  control={
                    <button
                      onClick={() => {
                        sfx.dismiss();
                        pushToast({ title: 'Memory cleared', body: 'All learned context has been reset.' });
                      }}
                      className="rounded-md border border-rose-300/25 px-2.5 py-1.5 font-mono text-[9.5px] text-rose-300/80 transition-colors hover:bg-rose-400/10"
                    >
                      RESET MEMORY
                    </button>
                  }
                />
                <SettingRow
                  label="Local-first storage"
                  desc="Nothing leaves this device"
                  control={<StatusDot tone="green" size={5} />}
                />
              </div>
              <div className="space-y-1">
                <SettingRow
                  label="Export session archive"
                  desc="Encrypted audit trail"
                  control={
                    <button
                      onClick={() => {
                        sfx.tick();
                        pushToast({ title: 'Archive exported', body: 'session-88F2.enc written to the vault.' });
                      }}
                      className="rounded-md border border-slate-400/15 px-2.5 py-1.5 font-mono text-[9.5px] text-slate-300 transition-colors hover:border-cyan-300/30"
                    >
                      EXPORT
                    </button>
                  }
                />
                <SettingRow
                  label="Privacy shield"
                  desc="Zero-knowledge context"
                  control={<ShieldCheck size={13} className="text-violet-300/80" />}
                />
              </div>
            </div>
          </GlassPanel>

          {/* About */}
          <GlassPanel className="p-5">
            <SectionTitle icon={Database} title="About" desc="Aurora Core" />
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <span className="font-mono text-[11px] text-slate-300">
                JARVIS <span className="text-slate-600">·</span> v{SYSTEM_INFO.version}
              </span>
              <span className="font-mono text-[11px] text-slate-500">BUILD {SYSTEM_INFO.build}</span>
              <span className="font-mono text-[11px] text-slate-500">OPERATOR: {USER.name.toUpperCase()}</span>
              <span className="font-mono text-[11px] text-slate-500">SESSION 88F2</span>
              <span className="ml-auto flex items-center gap-2">
                <Volume2 size={11} className="text-slate-600" />
                <span className="label !text-[8px] text-slate-600">ALL SYSTEMS NOMINAL</span>
              </span>
            </div>
          </GlassPanel>
        </div>

        <p className="pb-6 pt-8 text-center">
          <span className="label !text-[8px] text-slate-600">JARVIS · A PERSONAL AI OPERATING ENVIRONMENT · FRONTEND SIMULATION</span>
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title, desc }: { icon: typeof Palette; title: string; desc: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="grid h-8 w-8 place-items-center rounded-lg border border-slate-400/10 bg-white/[0.02] text-cyan-300/80">
        <Icon size={14} strokeWidth={1.6} />
      </span>
      <div>
        <p className="font-display text-[14px] font-medium tracking-wide text-slate-100">{title}</p>
        <p className="label !text-[8px]">{desc}</p>
      </div>
    </div>
  );
}

function SettingRow({ label, desc, control }: { label: string; desc: string; control: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg px-2 py-2.5 transition-colors hover:bg-white/[0.02]">
      <div className="min-w-0">
        <p className="text-[12.5px] text-slate-200">{label}</p>
        <p className="label !text-[8px]">{desc}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}
