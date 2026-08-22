/* ============================================================================
   JARVIS — Stage
   The spatial centre. The orb is always mounted and never unmounts between
   workspaces — views compose *around* it. Switching views moves the orb rather
   than replacing the screen, which is what makes navigation feel spatial.

   Overlays deliberately live in `App`, not here: `.stage` carries a z-index and
   therefore forms a stacking context, which would trap modal layers beneath the
   HUD chrome.
   ========================================================================== */

import { AnimatePresence, motion } from 'framer-motion';
import { useLayoutMetrics } from '../hooks/useLayoutMetrics';
import { JarvisOrb } from '../components/JarvisOrb/JarvisOrb';
import { OrbInstrument } from '../components/JarvisOrb/OrbInstrument';
import { OrbLabel } from '../components/JarvisOrb/OrbLabel';
import { VoiceVisualizer } from '../components/VoiceVisualizer/VoiceVisualizer';
import { SystemView } from '../components/views/SystemView';
import { MemoryView } from '../components/views/MemoryView';
import { VisionView } from '../components/views/VisionView';
import { MusicView } from '../components/views/MusicView';
import { FilesView } from '../components/views/FilesView';
import { SettingsView } from '../components/views/SettingsView';
import { HomeView } from '../components/views/HomeView';
import { useJarvisStore } from '../store/useJarvisStore';
import './stage.css';

interface Props {
  onAsk: (text: string) => void;
}

/**
 * Per-workspace orb treatment.
 *
 * Home shows the orb at full size, centred. Every other workspace parks it in
 * the same compact berth beneath the status bar, so it reads as one persistent
 * object that steps aside — not an element that jumps around per route. The
 * actual pixel values come from `useLayoutMetrics`, which both this component
 * and the workspace CSS read, so they cannot drift apart.
 */

export function Stage({ onAsk }: Props) {
  const view = useJarvisStore((s) => s.view);
  const reduced = useJarvisStore((s) => s.settings.reducedMotion);
  const { orbSize, recededScale, recededY } = useLayoutMetrics();

  const home = view === 'home';
  const scale = home ? 1 : recededScale;
  const y = home ? 0 : recededY;

  const spring = reduced
    ? { duration: 0.16 }
    : { type: 'spring' as const, stiffness: 180, damping: 26, mass: 1 };

  return (
    <main className="stage">
      {/* ---- Orb cluster: persistent across every workspace ---- */}
      <motion.div
        className="stage__orb"
        style={{ width: orbSize, height: orbSize }}
        animate={{ scale, y }}
        transition={spring}
      >
        <div className="stage__orb-inner">
          <JarvisOrb size={orbSize} />
          <OrbInstrument />
          <VoiceVisualizer size={orbSize} />
        </div>
        {/* Label rides the orb transform, then counter-scales so it stays legible. */}
        <OrbLabel scale={scale} />
      </motion.div>

      {/* ---- Workspace ---- */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          className="stage__view"
          initial={{ opacity: 0, filter: 'blur(10px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(10px)' }}
          transition={reduced ? { duration: 0.14 } : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        >
          {view === 'home' && <HomeView onAsk={onAsk} />}
          {view === 'system' && <SystemView />}
          {view === 'memory' && <MemoryView />}
          {view === 'vision' && <VisionView />}
          {view === 'music' && <MusicView />}
          {view === 'files' && <FilesView />}
          {view === 'settings' && <SettingsView />}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}
