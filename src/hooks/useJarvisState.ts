/* ============================================================================
   JARVIS — Conversation orchestration
   Owns the LISTENING → THINKING → SPEAKING → IDLE loop and translates AI
   actions into UI effects. This is the only place that sequences the machine,
   which keeps the state graph comprehensible.
   ========================================================================== */

import { useCallback, useEffect, useRef } from 'react';
import { on } from '../core/bus';
import { impulse } from '../core/renderBus';
import { useJarvisStore } from '../store/useJarvisStore';
import { ai, gesture, music, system, voice } from '../services';
import type { AIAction } from '../core/types';
import type { AccentId } from '../store/useJarvisStore';

export function useJarvisState() {
  const store = useJarvisStore;
  const cancelStream = useRef<(() => void) | null>(null);
  const speakTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ---- Action interpreter ------------------------------------------------ */
  const runActions = useCallback((actions: AIAction[]) => {
    const s = store.getState();
    for (const a of actions) {
      switch (a.type) {
        case 'navigate': {
          const view = a.payload?.view as string | undefined;
          if (view) s.setView(view as never);
          break;
        }
        case 'gesture_mode': {
          const on_ = Boolean(a.payload?.on);
          on_ ? gesture.enable() : gesture.disable();
          s.setGestureMode(on_);
          break;
        }
        case 'notify':
          s.setNotificationCenter(true);
          break;
        case 'music': {
          const act = a.payload?.action as string;
          if (act === 'play') music.play();
          else if (act === 'pause') music.pause();
          else if (act === 'next') music.next();
          break;
        }
        case 'vision':
          s.setVisionActive(Boolean(a.payload?.on));
          break;
        case 'scan':
          s.setScanning(true);
          void system.runDiagnostic().then(() => {
            store.getState().setScanning(false);
            store.getState().notify({
              title: 'Diagnostic complete',
              body: 'All seven subsystems returned nominal.',
              tone: 'success',
              ttl: 5200,
            });
          });
          break;
        case 'theme': {
          const accent = a.payload?.accent as AccentId | undefined;
          if (accent) s.set('accent', accent);
          break;
        }
        default:
          break;
      }
    }
  }, [store]);

  /* ---- Ask ---------------------------------------------------------------
     One public entry point: text in, full conversational cycle out.        */
  const ask = useCallback(
    async (text: string) => {
      const s = store.getState();
      if (!text.trim()) return;

      s.commit('user', text);
      s.setLiveUser(text);
      s.setState('THINKING');
      impulse(0.6);

      const res = await ai.ask(text, { view: s.view });

      // Actions fire as speech begins, so the UI moves with the voice.
      store.getState().setState('SPEAKING');
      runActions(res.actions);

      // Stream the reply into the caption layer while TTS "plays".
      let acc = '';
      store.getState().setLiveJarvis('');
      cancelStream.current?.();
      cancelStream.current = ai.stream(text, (chunk, done) => {
        if (done) {
          store.getState().commit('jarvis', acc.trim());
          return;
        }
        acc += chunk;
        store.getState().setLiveJarvis(acc);
      });

      voice.speak(res.reply, () => {
        const st = store.getState();
        st.setLiveJarvis('');
        st.setLiveUser('');
        st.settle();
      });
    },
    [runActions, store],
  );

  /* ---- Voice cycle ------------------------------------------------------- */
  const startListening = useCallback(
    (utterance?: string) => {
      const s = store.getState();
      if (s.state === 'LISTENING') return;
      voice.shutUp();
      s.setLiveJarvis('');
      s.setState('LISTENING');
      voice.listen(utterance ? { utterance } : undefined);
    },
    [store],
  );

  const stopListening = useCallback(() => {
    voice.stop();
  }, []);

  const cancelListening = useCallback(() => {
    voice.cancel();
    const s = store.getState();
    s.setLiveUser('');
    s.settle();
  }, [store]);

  /* ---- Bus wiring -------------------------------------------------------- */
  useEffect(() => {
    const offs = [
      on('voice:partial', ({ text }) => store.getState().setLiveUser(text)),
      on('voice:final', ({ text }) => {
        void ask(text);
      }),
      on('voice:cancel', () => {
        store.getState().setLiveUser('');
        store.getState().settle();
      }),
    ];
    return () => offs.forEach((f) => f());
  }, [ask, store]);

  useEffect(() => {
    return () => {
      cancelStream.current?.();
      if (speakTimer.current) clearTimeout(speakTimer.current);
    };
  }, []);

  return { ask, startListening, stopListening, cancelListening, runActions };
}
