import { useEffect } from 'react';
import { JarvisShell } from './views/JarvisShell';
import { createUiStore, attachStore } from './state/store';
import { useSoundSync } from './hooks/useToasts';

const ACCENT_VARS: Record<string, { rgb: string; hex: string }> = {
  cyan: { rgb: '79 227 255', hex: '#4fe3ff' },
  violet: { rgb: '139 140 255', hex: '#8b8cff' },
  emerald: { rgb: '74 222 128', hex: '#4ade80' },
};

export default function App() {
  const ui = createUiStore();
  attachStore(ui);
  useSoundSync(ui.settings.sound === 'on');

  // Push the selected accent into CSS variables used by the core visuals
  useEffect(() => {
    const v = ACCENT_VARS[ui.settings.accent] ?? ACCENT_VARS.cyan;
    document.documentElement.style.setProperty('--accent-rgb', v.rgb);
    document.documentElement.style.setProperty('--accent-hex', v.hex);
  }, [ui.settings.accent]);

  return <JarvisShell store={ui} />;
}
