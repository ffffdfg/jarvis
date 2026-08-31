import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, CircleDashed, Clock3, Plus, Sparkles } from 'lucide-react';
import { TASKS as SEED, TASKS_SUMMARY, type Task } from '../data/tasks';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface TasksViewProps {
  pushToast: (t: { title: string; body?: string }) => void;
}

const COLUMNS: Array<{ id: Task['status']; label: string }> = [
  { id: 'pending', label: 'Queued' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'done', label: 'Complete' },
];

const PRIORITY_STYLE = {
  high: 'bg-rose-400/90 shadow-[0_0_8px_rgba(251,113,133,0.7)]',
  medium: 'bg-amber-300/90 shadow-[0_0_8px_rgba(252,211,77,0.6)]',
  low: 'bg-slate-400/70',
};

export function TasksView({ pushToast }: TasksViewProps) {
  const [tasks, setTasks] = useState<Task[]>(SEED);
  const [newTitle, setNewTitle] = useState('');

  const move = (id: string, status: Task['status']) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    if (status === 'done') {
      sfx.toggleOn();
      pushToast({ title: 'Task complete', body: 'Marked as done and archived to memory.' });
    }
  };

  const addTask = () => {
    const title = newTitle.trim();
    if (!title) return;
    sfx.send();
    setTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title,
        description: 'Captured by JARVIS from voice input.',
        tag: 'JARVIS',
        priority: 'medium',
        status: 'pending',
        due: 'UNSCHEDULED',
      },
      ...prev,
    ]);
    setNewTitle('');
    pushToast({ title: 'Task added', body: '“' + title + '” queued for coordination.' });
  };

  return (
    <div className="scrollbar h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Coordination</p>
            <h1 className="font-display text-2xl font-medium tracking-tight text-slate-50">Tasks</h1>
            <p className="mt-1 text-[13px] text-slate-400">Coordinated actions across your workspace.</p>
          </div>
          <div className="flex items-center gap-2">
            {[
              { label: 'OPEN', value: TASKS_SUMMARY.open, tone: 'text-slate-200' },
              { label: 'TODAY', value: TASKS_SUMMARY.today, tone: 'text-cyan-300' },
              { label: 'IN PROGRESS', value: TASKS_SUMMARY.inProgress, tone: 'text-amber-300' },
            ].map((s) => (
              <span key={s.label} className="panel-subtle flex items-center gap-2 rounded-lg px-3 py-2">
                <span className={cn('font-mono text-[13px] tabular', s.tone)}>{s.value}</span>
                <span className="label !text-[7px]">{s.label}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Quick add */}
        <div className="panel mb-6 flex items-center gap-3 rounded-xl px-4 py-2">
          <Plus size={14} className="shrink-0 text-slate-500" />
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTask()}
            placeholder="Capture a new task… (JARVIS will coordinate it)"
            className="h-10 flex-1 bg-transparent text-[13.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
            aria-label="New task"
          />
          <button
            onClick={addTask}
            className="rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-3 py-1.5 text-[11.5px] font-medium text-cyan-200 transition-all hover:bg-cyan-400/20"
          >
            Add
          </button>
        </div>

        {/* Columns */}
        <div className="grid gap-4 md:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.id} className="min-w-0">
              <div className="mb-3 flex items-center gap-2 px-1">
                <span className="label-bright">{col.label}</span>
                <span className="font-mono text-[10px] text-slate-600">{tasks.filter((t) => t.status === col.id).length}</span>
              </div>
              <div className="space-y-2.5">
                <AnimatePresence initial={false}>
                  {tasks
                    .filter((t) => t.status === col.id)
                    .map((t) => (
                      <motion.div
                        key={t.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      >
                        <TaskCard task={t} onMove={move} onDetail={() => pushToast({ title: t.title, body: t.description })} />
                      </motion.div>
                    ))}
                </AnimatePresence>
                {tasks.filter((t) => t.status === col.id).length === 0 && (
                  <div className="panel-subtle grid h-24 place-items-center rounded-xl border-dashed">
                    <span className="label !text-[8px] text-slate-600">NOTHING HERE</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-10 flex items-center justify-center gap-2 pb-4">
          <Sparkles size={11} className="text-cyan-300/50" />
          <span className="label !text-[8px] text-slate-600">JARVIS REORDERS PRIORITIES EVERY 30 MINUTES</span>
        </p>
      </div>
    </div>
  );
}

function TaskCard({ task, onMove, onDetail }: { task: Task; onMove: (id: string, s: Task['status']) => void; onDetail: () => void }) {
  const done = task.status === 'done';
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border border-slate-400/10 bg-[#0d131b]/80 p-4 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/20 hover:shadow-[0_10px_30px_-14px_rgba(79,227,255,0.25)]',
        done && 'opacity-55',
      )}
    >
      <span className={cn('absolute left-0 top-0 h-full w-[2px]', PRIORITY_STYLE[task.priority])} />
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="rounded border border-slate-400/10 bg-white/[0.02] px-1.5 py-0.5 font-mono text-[8px] tracking-[0.14em] text-slate-500">
          {task.tag}
        </span>
        {task.status === 'done' ? (
          <Check size={14} className="text-emerald-300" />
        ) : task.status === 'in-progress' ? (
          <CircleDashed size={14} className="animate-spin text-amber-300" style={{ animationDuration: '6s' }} />
        ) : (
          <Clock3 size={13} className="text-slate-600" />
        )}
      </div>
      <button onClick={onDetail} className={cn('block text-left text-[13.5px] font-medium leading-snug text-slate-100', done && 'line-through decoration-slate-500/60')}>
        {task.title}
      </button>
      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">{task.description}</p>
      <div className="mt-3 flex items-center justify-between">
        <span className="label !text-[8px]">{task.due}</span>
        {!done ? (
          <button
            onClick={() => onMove(task.id, 'done')}
            aria-label="Mark complete"
            className="grid h-6 w-6 place-items-center rounded-full border border-slate-400/15 text-slate-600 transition-all hover:border-emerald-300/40 hover:text-emerald-300"
          >
            <Check size={11} strokeWidth={2.5} />
          </button>
        ) : (
          <button
            onClick={() => onMove(task.id, 'pending')}
            aria-label="Reopen"
            className="grid h-6 w-6 place-items-center rounded-full border border-slate-400/15 text-slate-600 transition-all hover:border-slate-300/40 hover:text-slate-200"
          >
            <span className="text-[10px]">↺</span>
          </button>
        )}
      </div>
      {task.status === 'in-progress' && (
        <div className="mt-2.5 flex items-center gap-2">
          <span className="h-[3px] w-1/2 overflow-hidden rounded-full bg-slate-400/10">
            <span className="block h-full w-full animate-pulse rounded-full bg-amber-300/70" />
          </span>
          <span className="label !text-[7px] text-amber-300/70">ACTIVE</span>
        </div>
      )}
    </div>
  );
}
