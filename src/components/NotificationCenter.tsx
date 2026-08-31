import { AnimatePresence, motion } from 'motion/react';
import { Bell, BrainCircuit, FileText, ShieldCheck, RefreshCw, Mic2, BellRing } from 'lucide-react';
import type { UiStore } from '../state/store';
import { timeAgo, cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

const ICON_MAP = {
  brain: BrainCircuit,
  voice: Mic2,
  doc: FileText,
  guard: ShieldCheck,
  sync: RefreshCw,
  bell: BellRing,
} as const;

export function NotificationCenter({ store }: { store: UiStore }) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={() => store.setShowNotifs(false)} />
      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        className="panel absolute right-16 top-12 z-50 w-[min(92vw,360px)] overflow-hidden rounded-xl"
        onMouseLeave={() => store.markAllRead()}
      >
        <div className="flex items-center justify-between border-b border-slate-400/10 px-4 py-3">
          <span className="label-bright flex items-center gap-2">
            <Bell size={13} /> Notifications
          </span>
          <span className="font-mono text-[9px] text-slate-600">{store.notifications.filter((n) => !n.read).length} NEW</span>
        </div>

        <div className="max-h-[52vh] overflow-y-auto scrollbar">
          <AnimatePresence initial={false}>
            {store.notifications.map((n, i) => {
              const Icon = ICON_MAP.brain;
              return (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 18, height: 0, marginBottom: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 34, delay: i * 0.03 }}
                  className="group relative flex items-start gap-3 border-b border-slate-400/[0.06] px-4 py-3 transition-colors hover:bg-white/[0.02]"
                >
                  {!n.read && <span className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(79,227,255,0.8)]" />}
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-slate-400/10 bg-white/[0.02] text-slate-400">
                    <Icon size={13} strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-[12.5px] leading-snug', n.read ? 'text-slate-400' : 'text-slate-200')}>{n.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500">{n.body}</p>
                    <p className="label mt-1.5 !text-[8px]">{timeAgo(n.time)}</p>
                  </div>
                  <button
                    onClick={() => store.dismissNotification(n.id)}
                    className="rounded p-1 text-slate-600 opacity-0 transition-opacity hover:text-slate-300 group-hover:opacity-100"
                    aria-label="Dismiss notification"
                  >
                    ✕
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {store.notifications.length === 0 && (
            <div className="px-4 py-10 text-center">
              <Bell size={20} className="mx-auto mb-3 text-slate-600" strokeWidth={1.5} />
              <p className="text-[12.5px] text-slate-400">No new signals</p>
              <p className="label mt-1 !text-[8px]">ALL CHANNELS SILENT</p>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            sfx.dismiss();
            store.markAllRead();
          }}
          className="w-full border-t border-slate-400/10 py-2.5 text-center text-[11px] tracking-[0.14em] text-slate-500 transition-colors hover:bg-white/[0.02] hover:text-slate-300"
        >
          MARK ALL AS READ
        </button>
      </motion.div>
    </>
  );
}
