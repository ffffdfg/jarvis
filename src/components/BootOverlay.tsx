import { AnimatePresence, motion } from 'motion/react';

const BOOT_LINES = [
  '> CORE IMAGE VERIFIED',
  '> NEURAL ARRAY — ONLINE',
  '> VAULT DECRYPTED · AES-256',
  '> SYNC — 4 NODES ALIGNED',
  '> AWAITING OPERATOR',
];

interface BootOverlayProps {
  booted: boolean;
}

/**
 * Cinematic entrance: logo fade → boot indicators → hand-off to the shell.
 */
export function BootOverlay({ booted }: BootOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(6px)' }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-[#05070a]"
      aria-hidden
    >
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative mb-6"
      >
        <svg width="92" height="92" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="20" fill="none" stroke="#1b2733" strokeWidth="1.5" />
          <circle
            cx="32"
            cy="32"
            r="20"
            fill="none"
            stroke="#4fe3ff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="94 32"
            transform="rotate(-60 32 32)"
            className="animate-dash-spin"
            style={{ transformOrigin: '32px 32px', animationDuration: '7s' }}
          />
          <circle cx="32" cy="32" r="7" fill="#4fe3ff" opacity="0.9" />
          <circle cx="32" cy="32" r="11" fill="none" stroke="#4fe3ff" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
        <div
          className="absolute inset-0 -z-10 rounded-full blur-2xl"
          style={{ background: 'radial-gradient(circle, rgba(79,227,255,0.22), transparent 70%)' }}
        />
      </motion.div>

      {/* Wordmark */}
      <motion.p
        initial={{ opacity: 0, letterSpacing: '0.6em' }}
        animate={{ opacity: 1, letterSpacing: '0.4em' }}
        transition={{ delay: 0.5, duration: 0.9, ease: 'easeOut' }}
        className="font-display text-[22px] font-semibold text-slate-100"
      >
        JARVIS
      </motion.p>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.6 }}
        className="label mt-2 text-slate-500"
      >
        PERSONAL AI SYSTEM · v4.2.1
      </motion.p>

      {/* Boot lines */}
      <div className="mt-10 w-64 space-y-1.5">
        {BOOT_LINES.map((line, i) => (
          <motion.p
            key={line}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.15 + i * 0.34, duration: 0.3 }}
            className="font-mono text-[10px] tracking-[0.14em] text-slate-500"
          >
            {line}
          </motion.p>
        ))}
      </div>

      {/* Progress */}
      <div className="mt-8 h-[2px] w-64 overflow-hidden rounded-full bg-slate-400/10">
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ delay: 0.6, duration: 2.5, ease: 'easeInOut' }}
          className="h-full rounded-full bg-cyan-300/70 shadow-[0_0_10px_rgba(79,227,255,0.7)]"
        />
      </div>

      {/* Fade the logo away right before hand-off */}
      <AnimatePresence>
        {booted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 bg-[#05070a]"
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
