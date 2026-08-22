/* ============================================================================
   JARVIS — Boot sequence
   Roughly four seconds of staged initialisation that resolves into the idle
   interface. It exists to establish that this is a system coming online, not a
   page loading. Skippable with any key or click — never trap the user.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useJarvisStore } from '../../store/useJarvisStore';
import './boot.css';

interface Step {
  label: string;
  detail: string;
  ms: number;
}

const STEPS: Step[] = [
  { label: 'Core system', detail: 'Kernel · 12 threads', ms: 620 },
  { label: 'Voice interface', detail: 'Capture · 48 kHz', ms: 520 },
  { label: 'Gesture system', detail: '21-point tracker', ms: 500 },
  { label: 'Vision system', detail: 'Buffer allocated', ms: 480 },
  { label: 'Memory core', detail: '35 nodes indexed', ms: 460 },
];

export function BootSequence() {
  const booted = useJarvisStore((s) => s.booted);
  const finishBoot = useJarvisStore((s) => s.finishBoot);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);

  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const skip = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setDone(true);
    setTimeout(finishBoot, 420);
  }, [finishBoot]);

  useEffect(() => {
    if (booted) return;
    if (reduced) {
      // Reduced motion: show the panel briefly, then resolve.
      setStep(STEPS.length - 1);
      const t = setTimeout(skip, 700);
      timers.current.push(t);
      return () => clearTimeout(t);
    }

    let acc = 340;
    STEPS.forEach((s, i) => {
      timers.current.push(setTimeout(() => setStep(i), acc));
      acc += s.ms;
    });
    timers.current.push(
      setTimeout(() => {
        setDone(true);
      }, acc + 260),
    );
    timers.current.push(setTimeout(finishBoot, acc + 1180));

    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [booted, finishBoot, reduced, skip]);

  useEffect(() => {
    if (booted) return;
    const onAny = () => skip();
    window.addEventListener('keydown', onAny);
    window.addEventListener('pointerdown', onAny);
    return () => {
      window.removeEventListener('keydown', onAny);
      window.removeEventListener('pointerdown', onAny);
    };
  }, [booted, skip]);

  return (
    <AnimatePresence>
      {!booted && (
        <motion.div
          className="boot"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(14px)' }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
        >
          <div className="boot__frame">
            <span className="boot__corner boot__corner--tl" />
            <span className="boot__corner boot__corner--tr" />
            <span className="boot__corner boot__corner--bl" />
            <span className="boot__corner boot__corner--br" />
          </div>

          <div className="boot__inner">
            <motion.div
              className="boot__title"
              initial={{ opacity: 0, letterSpacing: '1.4em' }}
              animate={{ opacity: 1, letterSpacing: '0.52em' }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              JARVIS
            </motion.div>

            <motion.div
              className="boot__sub"
              initial={{ opacity: 0 }}
              animate={{ opacity: done ? 0 : 1 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              Initializing
              <span className="boot__ellipsis">
                <i />
                <i />
                <i />
              </span>
            </motion.div>

            <ul className="boot__steps">
              {STEPS.map((s, i) => {
                const active = i === step;
                const complete = i < step || done;
                return (
                  <motion.li
                    key={s.label}
                    className="boot__step"
                    data-state={complete ? 'ok' : active ? 'active' : 'pending'}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{
                      opacity: i <= step ? 1 : 0.16,
                      x: i <= step ? 0 : -8,
                    }}
                    transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <span className="boot__step-led" />
                    <span className="boot__step-label">{s.label}</span>
                    <span className="boot__step-detail">{s.detail}</span>
                    <span className="boot__step-status">
                      {complete ? 'ONLINE' : active ? 'LINK' : '—'}
                    </span>
                  </motion.li>
                );
              })}
            </ul>

            <div className="boot__bar" aria-hidden="true">
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: done ? 1 : Math.max(0.04, (step + 1) / STEPS.length) }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>

            <AnimatePresence>
              {done && (
                <motion.div
                  className="boot__ready"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                >
                  <span className="boot__ready-mark">JARVIS</span>
                  <span className="boot__ready-state">ONLINE</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="boot__hint">Press any key to skip</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
