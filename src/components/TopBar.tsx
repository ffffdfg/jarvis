import { motion } from 'motion/react';
import { Bell, Menu, PanelRightClose, PanelRightOpen, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { UiStore } from '../state/store';
import { USER, SYSTEM_INFO } from '../data/identity';
import { useClock } from '../hooks/useInterval';
import { formatClock } from '../lib/utils';
import { StatusDot } from '../ui/StatusDot';
import { NotificationCenter } from './NotificationCenter';
import { QuickPrefs } from './QuickPrefs';
import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface TopBarProps {
  store: UiStore;
  onToggleMobileNav: () => void;
}

function JarvisLogo() {
  return (
    <svg width="26" height="26" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="20" fill="none" stroke="#1b2733" strokeWidth="2" />
      <circle
        cx="32"
        cy="32"
        r="20"
        fill="none"
        stroke="#4fe3ff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="94 32"
        transform="rotate(-60 32 32)"
      />
      <circle cx="32" cy="32" r="7" fill="#4fe3ff" opacity="0.9" />
      <circle cx="32" cy="32" r="11" fill="none" stroke="#4fe3ff" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

export function TopBar({ store, onToggleMobileNav }: TopBarProps) {
  const now = useClock(1000);
  const unread = store.notifications.filter((n) => !n.read).length;

  return (
    <header className="relative z-40 flex h-14 shrink-0 items-center gap-3 border-b border-slate-400/[0.07] bg-[#070a0f]/70 px-4 backdrop-blur-xl md:px-5">
      {/* Left — identity */}
      <div className="flex items-center gap-3">
        <button
          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-slate-200 lg:hidden"
          onClick={onToggleMobileNav}
          aria-label="Open navigation"
        >
          <Menu size={17} strokeWidth={1.75} />
        </button>
        <div className="flex items-center gap-2.5">
          <JarvisLogo />
          <div className="leading-none">
            <span className="font-display text-[15px] font-semibold tracking-[0.32em] text-slate-100">JARVIS</span>
            <span className="ml-2 font-mono text-[9px] text-slate-500">v{SYSTEM_INFO.version}</span>
          </div>
        </div>
      </div>

      {/* Center — context indicators */}
      {store.settings.statusPill && (
        <div className="mx-auto hidden items-center gap-6 md:flex">
          <span className="flex items-center gap-2">
            <StatusDot tone="green" size={5} />
            <span className="label">Online</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-cyan-300/80 shadow-[0_0_6px_rgba(79,227,255,0.8)]" />
            <span className="label">System core</span>
          </span>
          <span className="label tabular text-slate-400" aria-label="Current time">
            {formatClock(now)}
          </span>
          <span className="flex items-center gap-2">
            <ShieldCheck size={11} className="text-violet-300/80" />
            <span className="label">Secure</span>
          </span>
        </div>
      )}
      {!store.settings.statusPill && (
        <div className="mx-auto hidden items-center md:flex">
          <span className="label tabular text-slate-400" aria-label="Current time">
            {formatClock(now)}
          </span>
        </div>
      )}

      {/* Right — controls */}
      <div className="ml-auto flex items-center gap-1.5 md:ml-0">
        <button
          onClick={() => {
            sfx.select();
            store.setShowPalette(true);
          }}
          className="mr-1 hidden h-8 items-center gap-2 rounded-lg border border-slate-400/10 bg-white/[0.02] px-2.5 text-slate-500 transition-all hover:border-cyan-300/25 hover:bg-white/[0.04] hover:text-slate-300 sm:flex"
          aria-label="Open command palette"
        >
          <Search size={13} strokeWidth={1.75} />
          <span className="text-[11px]">Search</span>
          <span className="kbd">⌘K</span>
        </button>

        <button
          onClick={() => {
            sfx.select();
            store.setShowNotifs((v) => !v);
          }}
          className="relative grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-slate-200"
          aria-label="Notifications"
        >
          <Bell size={16} strokeWidth={1.75} />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-cyan-400/90 px-0.5 font-mono text-[8px] font-semibold text-slate-950">
              {unread}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            sfx.select();
            store.setShowIntel((v) => !v);
          }}
          className={cn(
            'hidden h-8 w-8 place-items-center rounded-lg transition-colors md:grid',
            store.showIntel ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
          )}
          aria-label="Toggle intelligence panel"
        >
          {store.showIntel ? <PanelRightClose size={16} strokeWidth={1.75} /> : <PanelRightOpen size={16} strokeWidth={1.75} />}
        </button>

        <button
          onClick={() => {
            sfx.select();
            store.setShowQuickPrefs((v) => !v);
          }}
          className={cn(
            'grid h-8 w-8 place-items-center rounded-lg transition-colors',
            store.showQuickPrefs ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
          )}
          aria-label="Quick preferences"
        >
          <SlidersHorizontal size={15} strokeWidth={1.75} />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-400/10" />

        <button
          onClick={() => {
            sfx.select();
            store.setShowProfile((v) => !v);
          }}
          className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.04]"
          aria-label="Profile menu"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full border border-cyan-300/25 bg-gradient-to-b from-slate-700/80 to-slate-800/80">
            <span className="font-mono text-[10px] font-medium text-cyan-200">{USER.initials}</span>
          </span>
          <span className="hidden text-left leading-tight xl:block">
            <span className="block text-[12px] font-medium text-slate-200">{USER.name}</span>
            <span className="label !text-[8px]">{USER.level}</span>
          </span>
          <span className="hidden xl:block">
            <StatusDot tone="green" size={5} />
          </span>
        </button>
      </div>

      {/* Popovers */}
      {store.showNotifs && <NotificationCenter store={store} />}
      {store.showQuickPrefs && <QuickPrefs store={store} />}

      {/* Profile dropdown */}
      {store.showProfile && <ProfileMenu store={store} />}
    </header>
  );
}

function ProfileMenu({ store }: { store: UiStore }) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={() => store.setShowProfile(false)} />
      <motion.div
        initial={{ opacity: 0, y: -6, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="panel absolute right-3 top-12 z-50 w-64 overflow-hidden rounded-xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-400/10 px-4 py-3.5">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-cyan-300/25 bg-gradient-to-b from-slate-700/80 to-slate-800/80 font-mono text-sm text-cyan-200">
            {USER.initials}
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-medium text-slate-100">{USER.name}</p>
            <p className="label !text-[8px]">{USER.title}</p>
            <p className="mt-1 flex items-center gap-1.5">
              <StatusDot tone="green" size={4} />
              <span className="font-mono text-[9px] text-emerald-300/80">AUTHENTICATED</span>
            </p>
          </div>
        </div>
        {[
          { label: 'Profile', hint: 'Identity & access', action: () => { store.setShowProfile(false); store.setView('settings'); } },
          { label: 'Preferences', hint: 'Core configuration', action: () => { store.setShowProfile(false); store.setView('settings'); } },
          { label: 'Session log', hint: 'View audit trail', action: () => {} },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => {
              sfx.select();
              item.action();
            }}
            className="group flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-cyan-400/[0.06]"
          >
            <span className="text-[12.5px] text-slate-300 group-hover:text-slate-100">{item.label}</span>
            <span className="label !text-[8px]">{item.hint}</span>
          </button>
        ))}
        <button
          onClick={() => {
            sfx.dismiss();
            store.setShowProfile(false);
          }}
          className="w-full border-t border-slate-400/10 px-4 py-2.5 text-left text-[12.5px] text-rose-300/80 transition-colors hover:bg-rose-400/[0.06]"
        >
          End session
        </button>
      </motion.div>
    </>
  );
}
