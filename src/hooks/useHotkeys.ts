import { useEffect } from 'react';
import { isTypingTarget } from '../lib/utils';

type HotkeyMap = Record<string, () => void>;

function normalize(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.metaKey) parts.push('mod');
  if (e.ctrlKey) parts.push('mod');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey) parts.push('shift');
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  parts.push(key);
  return parts.join('+');
}

/**
 * Global hotkeys. Ignores events originating from inputs/textareas.
 * Keys like "mod+k", "mod+1", "escape" supported.
 */
export function useHotkeys(map: HotkeyMap, active = true): void {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      const combo = normalize(e);
      const fn = map[combo];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [map, active]);
}
