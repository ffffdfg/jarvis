import { motion } from 'motion/react';
import { AudioLines, PanelRight, Volume2, VolumeX } from 'lucide-react';
import type { UiStore } from '../state/store';
import { Toggle } from '../ui/Toggle';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

export function QuickPrefs({ store }: { store: UiStore }) {
  const { settings, updateSettings } = store;
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={() => store.setShowQuickPrefs(false)} />
      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        className="panel absolute right-24 top-12 z-50 w-72 rounded-xl p-3"
      >
        <p className="label px-2 pb-2 pt-1">Quick preferences</p>
        <div className="space-y-0.5">
          <PrefRow
            icon={settings.sound === 'on' ? Volume2 : VolumeX}
            label="Interface sounds"
            hint="Feedback tones"
            control={
              <Toggle
                checked={settings.sound === 'on'}
                onChange={(v) => updateSettings({ sound: v ? 'on' : 'off' })}
                label="Interface sounds"
              />
            }
          />
          <PrefRow
            icon={AudioLines}
            label="Voice replies"
            hint="Spoken responses"
            control={<Toggle checked={settings.tts} onChange={(v) => updateSettings({ tts: v })} label="Voice replies" />}
          />
          <PrefRow
            icon={PanelRight}
            label="Intelligence panel"
            hint="Context sidebar"
            control={<Toggle checked={store.showIntel} onChange={(v) => store.setShowIntel(v)} label="Intelligence panel" />}
          />
        </div>
        <div className="mt-3 border-t border-slate-400/10 px-2 pb-1 pt-3">
          <p className="label mb-2">Accent</p>
          <div className="flex items-center gap-2">
            {[
              { id: 'cyan', c: '#4fe3ff' },
              { id: 'violet', c: '#8b8cff' },
              { id: 'emerald', c: '#4ade80' },
            ].map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  sfx.tick();
                  updateSettings({ accent: a.id });
                }}
                aria-label={`Accent ${a.id}`}
                className={cn(
                  'h-6 w-6 rounded-full border transition-transform hover:scale-110',
                  settings.accent === a.id ? 'border-white/40' : 'border-transparent',
                )}
                style={{ background: `${a.c}26`, boxShadow: `inset 0 0 0 4px ${a.c}59` }}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </>
  );
}

function PrefRow({
  icon: Icon,
  label,
  hint,
  control,
}: {
  icon: typeof Volume2;
  label: string;
  hint: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.03]">
      <span className="grid h-7 w-7 place-items-center rounded-md border border-slate-400/10 bg-white/[0.02] text-slate-400">
        <Icon size={13} strokeWidth={1.6} />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="text-[12px] text-slate-200">{label}</p>
        <p className="label !text-[8px]">{hint}</p>
      </div>
      {control}
    </div>
  );
}
