import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SECTIONS, type SectionId } from '../data/sections';
import { USER } from '../data/identity';
import type { UiStore } from '../state/store';
import { StatusDot } from '../ui/StatusDot';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

const GROUPS: Array<{ name: string; items: SectionId[] }> = [
  { name: 'Primary', items: ['home', 'chat'] },
  { name: 'Workspace', items: ['projects', 'memory', 'tasks'] },
  { name: 'System', items: ['system', 'settings'] },
];

interface SidebarProps {
  store: UiStore;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** Unique suffix so parallel instances never share motion layoutIds */
  instance?: string;
}

export function Sidebar({ store, mobileOpen, onCloseMobile, instance = 'main' }: SidebarProps) {
  const expanded = store.expandNav;
  const navigate = (id: SectionId) => {
    sfx.navigate();
    store.setView(id);
    onCloseMobile();
  };

  const content = (
    <nav
      className={cn(
        'flex h-full flex-col border-r border-slate-400/[0.07] bg-[#070a0f]/70 backdrop-blur-xl transition-[width] duration-300 ease-out',
        expanded ? 'w-[248px]' : 'w-[76px]',
      )}
      aria-label="Primary"
    >
      <div className="flex-1 overflow-visible px-2.5 py-4">
        {GROUPS.map((group) => (
          <div key={group.name} className="mb-5">
            {expanded && <p className="label mb-2 px-3">{group.name}</p>}
            <ul className="space-y-0.5">
              {group.items.map((id) => {
                const section = SECTIONS.find((s) => s.id === id)!;
                const Icon = section.icon;
                const active = store.view === id;
                return (
                  <li key={id}>
                    <button
                      onClick={() => navigate(id)}
                      aria-label={section.label}
                      title={section.label}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex w-full items-center gap-3 rounded-lg py-2.5 transition-all duration-200',
                        expanded ? 'px-3' : 'justify-center px-0',
                        active ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={`nav-active-${instance}`}
                          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          className="absolute inset-0 rounded-lg border border-cyan-300/15 bg-cyan-400/[0.07] shadow-[0_0_24px_-6px_rgba(79,227,255,0.35)]"
                        />
                      )}
                      {active && (
                        <motion.span
                          layoutId={`nav-bar-${instance}`}
                          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(79,227,255,0.9)]"
                        />
                      )}
                      <Icon
                        size={17}
                        strokeWidth={1.6}
                        className={cn('relative shrink-0 transition-all duration-200', active && 'drop-shadow-[0_0_6px_rgba(79,227,255,0.7)]')}
                      />
                      {expanded && (
                        <span className="relative flex-1 text-left text-[12.5px] font-medium tracking-wide">{section.label}</span>
                      )}
                      {expanded && active && section.labelHint && (
                        <span className="kbd relative opacity-70">{section.labelHint}</span>
                      )}
                      {!expanded && (
                        <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-md border border-slate-400/10 bg-[#0b1016]/95 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-200 opacity-0 shadow-xl backdrop-blur-xl transition-opacity duration-150 group-hover:opacity-100">
                          {section.label}
                          <span className="label ml-2 !text-[8px] text-slate-500">{section.labelHint}</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-400/[0.07] p-2.5">
        <div
          className={cn(
            'flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.03]',
            !expanded && 'justify-center',
          )}
        >
          <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border border-cyan-300/20 bg-gradient-to-b from-slate-700/70 to-slate-800/70">
            <span className="font-mono text-[10px] text-cyan-200">{USER.initials}</span>
            <span className="absolute -bottom-0.5 -right-0.5">
              <StatusDot tone="green" size={6} />
            </span>
          </span>
          {expanded && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[12px] font-medium text-slate-200">{USER.name}</p>
              <p className="label !text-[8px]">{USER.level} ACCESS</p>
            </div>
          )}
        </div>
        <button
          onClick={() => {
            sfx.tick();
            store.setExpandNav(!expanded);
          }}
          className={cn(
            'mt-1 flex w-full items-center gap-3 rounded-lg py-2 text-slate-500 transition-colors hover:bg-white/[0.03] hover:text-slate-300',
            expanded ? 'px-3' : 'justify-center px-0',
          )}
          aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
        >
          {expanded ? <ChevronLeft size={15} strokeWidth={1.75} /> : <ChevronRight size={15} strokeWidth={1.75} />}
          {expanded && <span className="text-[11.5px] tracking-wide">Collapse</span>}
        </button>
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop rail */}
      <div className="relative z-30 hidden shrink-0 lg:block">{content}</div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={onCloseMobile}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="fixed inset-y-0 left-0 z-50 lg:hidden"
            >
              {content}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
