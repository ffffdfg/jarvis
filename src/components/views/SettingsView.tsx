/* ============================================================================
   JARVIS — Settings
   Accessibility and performance controls are first-class here, not buried.
   Every option takes effect immediately and persists to localStorage.
   ========================================================================== */

import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { impulse } from '../../core/renderBus';
import { useJarvisStore, type AccentId } from '../../store/useJarvisStore';
import type { QualityTier } from '../../core/types';
import './settings.css';

const ACCENTS: Array<{ id: AccentId; label: string; swatch: string }> = [
  { id: 'blue', label: 'Electric Blue', swatch: 'rgb(64 156 255)' },
  { id: 'cyan', label: 'Cyan', swatch: 'rgb(62 214 226)' },
  { id: 'violet', label: 'Violet', swatch: 'rgb(138 124 255)' },
  { id: 'amber', label: 'Amber', swatch: 'rgb(245 176 92)' },
  { id: 'mint', label: 'Mint', swatch: 'rgb(74 222 168)' },
];

const QUALITY: Array<{ id: QualityTier; label: string; detail: string }> = [
  { id: 'ultra', label: 'Ultra', detail: 'Full particle field' },
  { id: 'high', label: 'High', detail: 'Recommended' },
  { id: 'balanced', label: 'Balanced', detail: 'Reduced density' },
  { id: 'efficient', label: 'Efficient', detail: 'Minimum GPU load' },
];

function Row({
  label,
  detail,
  checked,
  onChange,
}: {
  label: string;
  detail: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      className="setview__row"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-target={label}
      onClick={() => {
        onChange(!checked);
        impulse(0.35);
      }}
    >
      <span className="setview__row-text">
        <span className="setview__row-label">{label}</span>
        <span className="setview__row-detail">{detail}</span>
      </span>
      <span className="setview__switch" data-on={checked}>
        <span />
      </span>
    </button>
  );
}

export function SettingsView() {
  const settings = useJarvisStore((s) => s.settings);
  const set = useJarvisStore((s) => s.set);
  const clearTranscript = useJarvisStore((s) => s.clearTranscript);
  const focusMode = useJarvisStore((s) => s.focusMode);
  const setFocusMode = useJarvisStore((s) => s.setFocusMode);

  return (
    <div className="setview">
      <HolographicPanel className="setview__panel" title="Appearance" meta="THEME" from="left">
        <span className="hud-label">Accent</span>
        <div className="setview__accents">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              className="setview__accent"
              data-active={settings.accent === a.id}
              data-target={a.label}
              style={{ ['--sw' as string]: a.swatch }}
              onClick={() => {
                set('accent', a.id);
                impulse(0.5);
              }}
              aria-label={a.label}
              aria-pressed={settings.accent === a.id}
              title={a.label}
            >
              <span className="setview__accent-dot" />
            </button>
          ))}
        </div>

        <div className="setview__rows">
          <Row
            label="High contrast"
            detail="Stronger text and edges"
            checked={settings.highContrast}
            onChange={(v) => set('highContrast', v)}
          />
          <Row
            label="Compact density"
            detail="Tighter HUD margins"
            checked={settings.density === 'compact'}
            onChange={(v) => set('density', v ? 'compact' : 'comfortable')}
          />
        </div>
      </HolographicPanel>

      <HolographicPanel className="setview__panel" title="Interaction" meta="INPUT" from="bottom">
        <div className="setview__rows">
          <Row
            label="Holographic reticle"
            detail="Replace the system cursor"
            checked={settings.reticle}
            onChange={(v) => set('reticle', v)}
          />
          <Row
            label="Reduced motion"
            detail="Suppress ambient animation"
            checked={settings.reducedMotion}
            onChange={(v) => set('reducedMotion', v)}
          />
          <Row
            label="Captions"
            detail="Show spoken text on screen"
            checked={settings.captions}
            onChange={(v) => set('captions', v)}
          />
          <Row
            label="Focus mode"
            detail="Hide all peripheral chrome"
            checked={focusMode}
            onChange={setFocusMode}
          />
        </div>
      </HolographicPanel>

      <HolographicPanel className="setview__panel" title="Performance" meta="RENDER" from="right">
        <div className="setview__quality">
          {QUALITY.map((q) => (
            <button
              key={q.id}
              className="setview__tier"
              data-active={settings.quality === q.id}
              data-target={`${q.label} quality`}
              onClick={() => set('quality', q.id)}
              aria-pressed={settings.quality === q.id}
            >
              <span className="setview__tier-label">{q.label}</span>
              <span className="setview__tier-detail">{q.detail}</span>
            </button>
          ))}
        </div>
        <p className="setview__note">
          Quality adapts automatically if the frame rate drops below 45 fps. This tier sets the
          ceiling.
        </p>
      </HolographicPanel>

      <HolographicPanel className="setview__panel setview__panel--about" title="About" meta="BUILD" from="bottom" tone="muted">
        <p className="setview__about">
          This is an interface prototype. Every subsystem — language, speech, hand tracking, vision
          and system access — is simulated by a mock service behind a typed contract, so a real
          backend can be connected without touching the interface layer.
        </p>
        <div className="setview__about-grid">
          <div>
            <span className="hud-label">Version</span>
            <span className="hud-value">1.0.0 · UI ONLY</span>
          </div>
          <div>
            <span className="hud-label">Renderer</span>
            <span className="hud-value">WEBGL2 / CANVAS2D</span>
          </div>
        </div>
        <button className="setview__danger" onClick={clearTranscript} data-target="Clear transcript">
          Clear transcript
        </button>
      </HolographicPanel>
    </div>
  );
}
