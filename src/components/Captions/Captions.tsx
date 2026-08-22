/* ============================================================================
   JARVIS — Conversation captions
   The user's utterance sits above the orb, JARVIS's reply below it. Elegant
   floating typography, no bubbles, no avatars — this is the anti-chat.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useJarvisStore } from '../../store/useJarvisStore';
import './captions.css';

const spring = { type: 'spring' as const, stiffness: 300, damping: 32, mass: 0.7 };

export function Captions() {
  const liveUser = useJarvisStore((s) => s.liveUser);
  const liveJarvis = useJarvisStore((s) => s.liveJarvis);
  const state = useJarvisStore((s) => s.state);
  const captionsOn = useJarvisStore((s) => s.settings.captions);

  if (!captionsOn) return null;

  return (
    <>
      {/* ---- User utterance, above the orb ---- */}
      <div className="caption caption--user" aria-live="polite">
        <AnimatePresence mode="wait">
          {liveUser && (
            <motion.div
              key="user"
              className="caption__wrap"
              initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={spring}
            >
              <span className="caption__role">You</span>
              <p className="caption__text caption__text--user">
                <span className="caption__quote">“</span>
                {liveUser}
                <span className="caption__quote">”</span>
                {state === 'LISTENING' && <span className="caption__caret" />}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ---- JARVIS reply, below the orb ---- */}
      <div className="caption caption--jarvis" aria-live="polite">
        <AnimatePresence mode="wait">
          {liveJarvis && (
            <motion.div
              key="jarvis"
              className="caption__wrap"
              initial={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 8, filter: 'blur(6px)' }}
              transition={spring}
            >
              <span className="caption__role caption__role--jarvis">JARVIS</span>
              <p className="caption__text caption__text--jarvis">{liveJarvis}</p>
            </motion.div>
          )}

          {!liveJarvis && state === 'THINKING' && (
            <motion.div
              key="thinking"
              className="caption__wrap"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <span className="caption__thinking">
                <i />
                <i />
                <i />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
