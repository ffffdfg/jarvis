/* ============================================================================
   JARVIS — Gesture control binding
   Maps the gesture vocabulary onto UI intents, and provides the full keyboard
   fallback so every gesture-only capability remains reachable without a hand.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { on } from '../core/bus';
import { impulse } from '../core/renderBus';
import { GESTURE_LABEL, gesture } from '../services';
import { useJarvisStore } from '../store/useJarvisStore';
import type { GestureId } from '../core/types';

interface Options {
  startListening: (utterance?: string) => void;
  cancelListening: () => void;
}

/** Elements under the virtual cursor that a pinch should activate. */
function hitTarget(x: number, y: number): HTMLElement | null {
  if (typeof document.elementFromPoint !== 'function') return null;
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  if (!el) return null;
  return el.closest<HTMLElement>('[data-target]') ?? null;
}

export function useGestureControl({ startListening, cancelListening }: Options): void {
  const store = useJarvisStore;
  /** Re-entrancy latch for synthesised activations. */
  const synthesizing = useRef(false);

  /* ---- Gesture → intent -------------------------------------------------- */
  useEffect(() => {
    const off = on('gesture:event', (ev) => {
      const s = store.getState();
      if (!s.gestureMode && ev.id !== 'open_palm') return;

      s.setLastGesture({ id: ev.id, label: GESTURE_LABEL[ev.id] });

      switch (ev.id) {
        case 'open_palm':
          if (!s.gestureMode) {
            gesture.enable();
            s.setGestureMode(true);
          }
          break;

        case 'pinch': {
          // A pointer-driven pinch IS a real mouse press — the browser will
          // deliver its own click, so synthesising one here would fire every
          // action twice. Only injected (keyboard / legend / demo) pinches
          // need a synthetic activation.
          const x = ev.position.x * window.innerWidth;
          const y = ev.position.y * window.innerHeight;
          const el = hitTarget(x, y);
          if (el) {
            el.dispatchEvent(new CustomEvent('gesture-select', { bubbles: true }));
            if (ev.source !== 'pointer' && !synthesizing.current) {
              // Guard against a synthetic click landing on the very control
              // that dispatched the gesture, which would recurse.
              synthesizing.current = true;
              try {
                el.click();
              } finally {
                synthesizing.current = false;
              }
            }
            impulse(0.8);
          } else {
            impulse(0.3);
          }
          break;
        }

        case 'swipe_left':
          s.cycleView(1);
          break;
        case 'swipe_right':
          s.cycleView(-1);
          break;
        case 'swipe_up':
          s.setCommandDeck(true);
          break;
        case 'swipe_down':
          if (s.commandDeckOpen) s.setCommandDeck(false);
          else if (s.radialOpen) s.setRadial(false);
          else if (s.notificationCenterOpen) s.setNotificationCenter(false);
          else if (s.view !== 'home') s.setView('home');
          break;

        case 'palm_hold':
          s.setRadial(!s.radialOpen);
          break;

        case 'fist':
          cancelListening();
          s.setRadial(false);
          s.setCommandDeck(false);
          break;

        default:
          break;
      }
    });
    return off;
  }, [cancelListening, store]);

  /* ---- Keyboard fallback -------------------------------------------------
     Every gesture has a key. This is the accessibility contract.          */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = store.getState();
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.tagName === 'INPUT' ||
          e.target.tagName === 'TEXTAREA' ||
          e.target.isContentEditable);

      // Escape always works, even mid-typing.
      if (e.key === 'Escape') {
        if (s.commandDeckOpen) s.setCommandDeck(false);
        else if (s.radialOpen) s.setRadial(false);
        else if (s.notificationCenterOpen) s.setNotificationCenter(false);
        else if (s.state === 'LISTENING') cancelListening();
        else if (s.view !== 'home') s.setView('home');
        return;
      }

      if (typing) return;

      // While a modal surface owns the keyboard, only its own bindings apply.
      // (The deck and radial menu register their own capture-phase handlers.)
      if (s.commandDeckOpen || s.radialOpen) return;

      switch (e.key) {
        case ' ':
          // Space is push-to-talk.
          e.preventDefault();
          if (s.state !== 'LISTENING') startListening();
          break;
        case 'Tab':
          // Let the browser handle focus traversal.
          return;
        case 'g':
        case 'G': {
          const next = !s.gestureMode;
          next ? gesture.enable() : gesture.disable();
          s.setGestureMode(next);
          break;
        }
        case 'k':
        case 'K':
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            s.setCommandDeck(!s.commandDeckOpen);
          } else {
            s.setCommandDeck(!s.commandDeckOpen);
          }
          break;
        case 'r':
        case 'R':
          s.setRadial(!s.radialOpen);
          break;
        case 'n':
        case 'N':
          s.setNotificationCenter(!s.notificationCenterOpen);
          break;
        case 't':
        case 'T':
          s.setTranscriptOpen(!s.transcriptOpen);
          break;
        case 'f':
        case 'F':
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen().catch(() => undefined);
          break;
        case 'ArrowRight':
          s.cycleView(1);
          break;
        case 'ArrowLeft':
          s.cycleView(-1);
          break;
        case 'ArrowUp':
          s.setCommandDeck(true);
          break;
        case 'ArrowDown':
          if (s.commandDeckOpen) s.setCommandDeck(false);
          else if (s.radialOpen) s.setRadial(false);
          else s.setView('home');
          break;
        case '1':
          s.setView('home');
          break;
        case '2':
          s.setView('system');
          break;
        case '3':
          s.setView('memory');
          break;
        case '4':
          s.setView('vision');
          break;
        case '5':
          s.setView('music');
          break;
        case '6':
          s.setView('files');
          break;
        case '7':
          s.setView('settings');
          break;
        default:
          break;
      }

      // Simulate raw gestures with the number row + modifier, for demos.
      if (e.shiftKey) {
        const map: Record<string, GestureId> = {
          P: 'open_palm',
          I: 'pinch',
          H: 'palm_hold',
          O: 'fist',
          Z: 'two_finger_pinch',
          E: 'rotate',
        };
        const g = map[e.key.toUpperCase()];
        if (g) gesture.dispatch(g);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cancelListening, startListening, store]);

  /* ---- Keep service and store in sync ------------------------------------ */
  useEffect(() => {
    const off = on('gesture:enabled', ({ enabled }) => {
      if (useJarvisStore.getState().gestureMode !== enabled) {
        useJarvisStore.getState().setGestureMode(enabled);
      }
    });
    return off;
  }, []);
}
