/* ============================================================================
   JARVIS — Contextual panels
   Panels that appear in response to conversation (a weather query summons the
   weather panel) rather than living permanently on screen. They auto-retire.
   ========================================================================== */

import { AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { on } from '../../core/bus';
import { CALENDAR, WEATHER } from '../../services/mockData';
import { useJarvisStore } from '../../store/useJarvisStore';
import './contextPanels.css';

/** Map an utterance to the panel it should summon. */
const TRIGGERS: Array<{ test: RegExp; panel: string }> = [
  { test: /\b(weather|forecast|temperature|rain)\b/i, panel: 'weather' },
  { test: /\b(calendar|schedule|agenda|meeting)\b/i, panel: 'calendar' },
  { test: /\b(performance|fps|load|thermal)\b/i, panel: 'performance' },
];

export function ContextPanels() {
  const panels = useJarvisStore((s) => s.panels);
  const showPanel = useJarvisStore((s) => s.showPanel);
  const hidePanel = useJarvisStore((s) => s.hidePanel);
  const view = useJarvisStore((s) => s.view);

  /* Summon on final transcript. */
  useEffect(() => {
    return on('voice:final', ({ text }) => {
      for (const t of TRIGGERS) {
        if (t.test.test(text)) {
          showPanel(t.panel);
          // Auto-retire so the stage doesn't accumulate clutter.
          setTimeout(() => useJarvisStore.getState().hidePanel(t.panel), 22_000);
        }
      }
    });
  }, [showPanel]);

  /* Panels only belong on the home stage. */
  useEffect(() => {
    if (view !== 'home') panels.forEach(hidePanel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  if (view !== 'home') return null;

  return (
    <div className="ctxpanels">
      <AnimatePresence>
        {panels.includes('weather') && (
          <HolographicPanel
            key="weather"
            className="ctxpanel ctxpanel--weather"
            title="Weather"
            meta={WEATHER.location.toUpperCase()}
            from="left"
            tilt
          >
            <div className="ctxpanel__weather">
              <span className="ctxpanel__temp">{WEATHER.now}°</span>
              <div>
                <span className="ctxpanel__cond">{WEATHER.condition}</span>
                <span className="ctxpanel__sub">
                  H {WEATHER.high}° · L {WEATHER.low}° · {WEATHER.wind} km/h
                </span>
              </div>
            </div>
            <div className="ctxpanel__hours">
              {WEATHER.hourly.map((v, i) => (
                <span key={i} style={{ height: `${((v - 10) / 12) * 100}%` }} />
              ))}
            </div>
            <button className="ctxpanel__close" onClick={() => hidePanel('weather')} aria-label="Close weather" data-target="Close">
              ×
            </button>
          </HolographicPanel>
        )}

        {panels.includes('calendar') && (
          <HolographicPanel
            key="calendar"
            className="ctxpanel ctxpanel--calendar"
            title="Calendar"
            meta="TODAY"
            from="right"
            tilt
          >
            <ul className="ctxpanel__cal">
              {CALENDAR.map((c) => (
                <li key={c.time}>
                  <span className="ctxpanel__cal-time">{c.time}</span>
                  <span className="ctxpanel__cal-body">
                    <span className="ctxpanel__cal-title">{c.title}</span>
                    <span className="ctxpanel__sub">{c.with}</span>
                  </span>
                </li>
              ))}
            </ul>
            <button className="ctxpanel__close" onClick={() => hidePanel('calendar')} aria-label="Close calendar" data-target="Close">
              ×
            </button>
          </HolographicPanel>
        )}
      </AnimatePresence>
    </div>
  );
}
