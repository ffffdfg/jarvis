/* ============================================================================
   JARVIS — Ambient life
   Autonomous behaviour that makes the system feel inhabited when nobody is
   interacting: periodic scans, occasional status notices, memory consolidation.

   Tuning note: everything here is deliberately infrequent and low-contrast. The
   goal is "something is running", not "something needs you".
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { useJarvisStore } from '../store/useJarvisStore';
import { system } from '../services';

interface AmbientEvent {
  weight: number;
  run: (store: typeof useJarvisStore) => void;
}

const EVENTS: AmbientEvent[] = [
  {
    weight: 3,
    run: (store) => {
      const s = store.getState();
      s.setScanning(true);
      setTimeout(() => store.getState().setScanning(false), 2600);
    },
  },
  {
    weight: 2,
    run: (store) => {
      store.getState().notify({
        title: 'Memory consolidated',
        body: `Pruned ${120 + Math.floor(Math.random() * 180)} stale embeddings.`,
        tone: 'info',
        ttl: 5000,
      });
    },
  },
  {
    weight: 2,
    run: (store) => {
      void system.runDiagnostic().then((rows) => {
        const bad = rows.find((r) => !r.ok);
        store.getState().notify({
          title: bad ? 'Subsystem attention' : 'Diagnostic pass',
          body: bad ? `${bad.label}: ${bad.value}` : 'All subsystems nominal.',
          tone: bad ? 'warn' : 'success',
          ttl: 5200,
        });
      });
    },
  },
  {
    weight: 1,
    run: (store) => {
      store.getState().notify({
        title: 'Uplink',
        body: 'Backup channel synchronised. Latency within budget.',
        tone: 'info',
        ttl: 4600,
      });
    },
  },
  {
    weight: 1,
    run: (store) => {
      store.getState().notify({
        title: 'Calendar',
        body: 'Design review begins in 30 minutes.',
        tone: 'warn',
        ttl: 6400,
      });
    },
  },
];

function pick(): AmbientEvent {
  const total = EVENTS.reduce((a, e) => a + e.weight, 0);
  let r = Math.random() * total;
  for (const e of EVENTS) {
    r -= e.weight;
    if (r <= 0) return e;
  }
  return EVENTS[0];
}

export function useAmbientLife(): void {
  const booted = useJarvisStore((s) => s.booted);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!booted) return;

    // A single welcome beat, then the loop settles into a slow rhythm.
    const welcome = setTimeout(() => {
      useJarvisStore.getState().notify({
        title: 'JARVIS',
        body: 'All systems online. Say “show memory” or press R for the radial menu.',
        tone: 'success',
        ttl: 7000,
      });
    }, 1400);

    const schedule = () => {
      // 45–95 s between ambient events.
      const delay = 45_000 + Math.random() * 50_000;
      timer.current = setTimeout(() => {
        const s = useJarvisStore.getState();
        // Never interrupt a conversation or a focused session.
        const busy =
          s.state === 'LISTENING' || s.state === 'THINKING' || s.state === 'SPEAKING' || s.focusMode;
        if (!busy) pick().run(useJarvisStore);
        schedule();
      }, delay);
    };
    schedule();

    return () => {
      clearTimeout(welcome);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [booted]);
}
