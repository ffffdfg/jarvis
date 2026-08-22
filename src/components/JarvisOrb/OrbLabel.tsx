/* ============================================================================
   JARVIS — Orb label
   The state caption beneath the orb. It is a child of the orb's transform, so
   it tracks the orb as workspaces move it, then counter-scales so the type
   never shrinks below legibility.

   Text transitions are staged: the old label blurs out before the new resolves,
   so a state change reads as the system re-focusing, not a string swap.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { STATE_COPY } from '../../core/machine';
import { useJarvisStore } from '../../store/useJarvisStore';
import './orbLabel.css';

interface Props {
  /** Current orb scale, so the label can undo it. */
  scale: number;
}

const GAP_PX = 26;

export function OrbLabel({ scale }: Props) {
  const state = useJarvisStore((s) => s.state);
  const view = useJarvisStore((s) => s.view);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const liveJarvis = useJarvisStore((s) => s.liveJarvis);
  const copy = STATE_COPY[state];

  // Hide while a reply streams (the caption owns that space) and in workspaces
  // where the orb has receded far enough that a caption would just be noise.
  const hidden = Boolean(liveJarvis) || (view !== 'home' && scale < 0.45);

  return (
    <div
      className="orblabel-anchor"
      // Keep the visual gap constant regardless of how far the orb has receded.
      style={{ top: `calc(100% + ${(GAP_PX / scale).toFixed(1)}px)` }}
    >
      <motion.div
        className="orblabel"
        animate={{ opacity: hidden ? 0 : 1, scale: 1 / scale, y: hidden ? 8 : 0 }}
        transition={reduced ? { duration: 0.14 } : { type: 'spring', stiffness: 220, damping: 28 }}
        aria-live="polite"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={state}
            className="orblabel__inner"
            initial={{ opacity: 0, filter: 'blur(7px)', y: 6 }}
            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
            exit={{ opacity: 0, filter: 'blur(7px)', y: -6 }}
            transition={reduced ? { duration: 0.12 } : { duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="orblabel__title" data-state={state}>
              {copy.title}
            </span>
            <span className="orblabel__sub">{copy.sub}</span>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
