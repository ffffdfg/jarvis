import { CalendarDays, CheckSquare, FolderKanban, Moon, Sparkles, Workflow } from 'lucide-react';
import { sfx } from '../lib/sfx';

const ACTIONS = [
  { id: 'summarize', label: 'Summarize my day', icon: Sparkles },
  { id: 'tasks', label: 'Check my tasks', icon: CheckSquare },
  { id: 'focus', label: 'Start focus mode', icon: Moon },
  { id: 'calendar', label: "What's on my calendar?", icon: CalendarDays },
  { id: 'brief', label: 'Prepare my briefing', icon: Workflow },
  { id: 'workspace', label: 'Open workspace', icon: FolderKanban },
];

interface QuickActionsProps {
  onAction: (id: string) => void;
  className?: string;
}

export function QuickActions({ onAction, className }: QuickActionsProps) {
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={() => {
                sfx.tick();
                onAction(action.id);
              }}
              className="group flex items-center gap-2 rounded-full border border-slate-400/10 bg-white/[0.02] px-3.5 py-1.5 text-slate-400 transition-all duration-200 hover:border-cyan-300/25 hover:bg-cyan-400/[0.06] hover:text-cyan-100 hover:shadow-[0_0_18px_-6px_rgba(79,227,255,0.4)]"
            >
              <Icon size={13} strokeWidth={1.6} className="transition-transform duration-200 group-hover:scale-110" />
              <span className="text-[12px] font-medium tracking-wide">{action.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
