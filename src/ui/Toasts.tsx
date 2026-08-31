import { AnimatePresence, motion } from 'motion/react';
import type { Toast } from '../hooks/useToasts';
import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '../lib/utils';

const KIND = {
  info: { Icon: Info, tone: 'text-cyan-300' },
  alert: { Icon: TriangleAlert, tone: 'text-amber-300' },
  success: { Icon: CheckCircle2, tone: 'text-emerald-300' },
} as const;

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[90] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => {
          const { Icon, tone } = KIND.success;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="panel pointer-events-auto flex w-full items-start gap-3 rounded-xl px-4 py-3"
            >
              <Icon size={15} className={cn('mt-0.5 shrink-0', tone)} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-slate-100">{t.title}</p>
                {t.body && <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{t.body}</p>}
              </div>
              <button
                onClick={() => onDismiss(t.id)}
                className="rounded p-1 text-slate-500 transition-colors hover:text-slate-200"
                aria-label="Dismiss"
              >
                <span className="text-xs">✕</span>
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
