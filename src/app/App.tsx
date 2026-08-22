/* ============================================================================
   JARVIS — Application shell
   Composition root: atmosphere, stage, HUD chrome, overlays.

   Overlay layers are siblings of the stage rather than children. `.stage` sets
   a z-index and so forms a stacking context; nesting modals inside it would
   cap them below the HUD chrome no matter how high their own z-index went.
   ========================================================================== */

import { Background } from '../components/Background/Background';
import { BootSequence } from '../components/BootSequence/BootSequence';
import { Captions } from '../components/Captions/Captions';
import { CommandBar } from '../components/CommandBar/CommandBar';
import { CommandDeck } from '../components/CommandDeck/CommandDeck';
import { ContextPanels } from '../components/ContextPanels/ContextPanels';
import { GestureCursor } from '../components/GestureCursor/GestureCursor';
import { GestureHUD } from '../components/GestureHUD/GestureHUD';
import { NotificationCenter } from '../components/NotificationCenter/NotificationCenter';
import { NotificationToasts } from '../components/NotificationCenter/NotificationToasts';
import { RadialMenu } from '../components/RadialMenu/RadialMenu';
import { StatusBar } from '../components/StatusBar/StatusBar';
import { Stage } from './Stage';
import { SystemHUD } from '../components/SystemHUD/SystemHUD';
import { TranscriptPanel } from '../components/TranscriptPanel/TranscriptPanel';
import { useAmbientLife } from '../hooks/useAmbientLife';
import { useGestureControl } from '../hooks/useGestureControl';
import { useJarvisState } from '../hooks/useJarvisState';
import { usePointerTracking, useQualityGovernor } from '../hooks/usePointer';
import { useThemeSync } from '../hooks/useThemeSync';
import { useJarvisStore } from '../store/useJarvisStore';
import './app.css';

export function App() {
  const quality = useJarvisStore((s) => s.settings.quality);

  usePointerTracking();
  useQualityGovernor(quality);
  useThemeSync();

  const { ask, startListening, stopListening, cancelListening } = useJarvisState();
  useGestureControl({ startListening, cancelListening });
  useAmbientLife();

  return (
    <div className="app">
      {/* Ambient */}
      <Background />

      {/* Spatial composition */}
      <Stage onAsk={ask} />
      <Captions />
      <ContextPanels />

      {/* Peripheral chrome */}
      <StatusBar />
      <SystemHUD />
      <GestureHUD />
      <CommandBar onAsk={ask} onListen={startListening} onStop={stopListening} />

      {/* Overlays — siblings of the stage, never children */}
      <RadialMenu />
      <CommandDeck onAsk={ask} />
      <TranscriptPanel />
      <NotificationCenter />
      <NotificationToasts />

      {/* Input + boot */}
      <GestureCursor />
      <BootSequence />
    </div>
  );
}
