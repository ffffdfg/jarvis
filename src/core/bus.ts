/* ============================================================================
   JARVIS — Event bus
   Decouples services (voice, gesture, vision, system) from the store and from
   each other. Services emit; hooks subscribe. Swapping a mock for a real
   implementation means keeping the same emissions.
   ========================================================================== */

import type { GestureEvent, HandFrame, JarvisNotification } from './types';

export interface BusEvents {
  'voice:start': void;
  'voice:partial': { text: string };
  'voice:final': { text: string };
  'voice:cancel': void;
  'voice:level': { level: number };

  'tts:start': { text: string };
  'tts:chunk': { text: string; index: number };
  'tts:end': void;

  'gesture:event': GestureEvent;
  'gesture:frame': HandFrame;
  'gesture:enabled': { enabled: boolean };

  'notify:push': JarvisNotification;

  'ui:navigate': { view: string };
  'ui:radial': { open: boolean };
  'ui:impulse': { strength: number };
  'ui:target': { label: string | null };
}

type Handler<K extends keyof BusEvents> = (payload: BusEvents[K]) => void;

const handlers = new Map<keyof BusEvents, Set<Handler<never>>>();

export function on<K extends keyof BusEvents>(event: K, fn: Handler<K>): () => void {
  let set = handlers.get(event);
  if (!set) {
    set = new Set();
    handlers.set(event, set);
  }
  set.add(fn as Handler<never>);
  return () => {
    set!.delete(fn as Handler<never>);
  };
}

export function emit<K extends keyof BusEvents>(
  event: K,
  ...args: BusEvents[K] extends void ? [] : [BusEvents[K]]
): void {
  const set = handlers.get(event);
  if (!set) return;
  const payload = args[0] as BusEvents[K];
  for (const fn of set) (fn as Handler<K>)(payload);
}
