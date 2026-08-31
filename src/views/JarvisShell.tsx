import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ChatMessage } from '../data/chat';
import { INITIAL_TRANSCRIPT } from '../data/chat';
import type { UiStore } from '../state/store';
import { useHotkeys } from '../hooks/useHotkeys';
import { useTelemetry } from '../hooks/useTelemetry';
import { useVoice } from '../hooks/useVoice';
import { useToasts } from '../hooks/useToasts';
import { useInterval } from '../hooks/useInterval';
import { TopBar } from '../components/TopBar';
import { Sidebar } from '../components/Sidebar';
import { Atmosphere } from '../components/Atmosphere';
import { CommandPalette, type PaletteAction } from '../components/CommandPalette';
import { IntelligencePanel } from '../components/IntelligencePanel';
import { BootOverlay } from '../components/BootOverlay';
import { Toasts } from '../ui/Toasts';
import { HomeView } from './HomeView';
import { ChatView } from './ChatView';
import { TasksView } from './TasksView';
import { MemoryView } from './MemoryView';
import { SystemView } from './SystemView';
import { SettingsView } from './SettingsView';
import { ProjectsView } from './ProjectsView';
import { core, responseToMessages, speakAloud, stopSpeech } from '../lib/jarvisCore';
import { sfx } from '../lib/sfx';
import { uid } from '../lib/utils';

interface JarvisShellProps {
  store: UiStore;
}

export function JarvisShell({ store }: JarvisShellProps) {
  const { toasts, push, dismiss } = useToasts();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_TRANSCRIPT);
  const [expandCore, setExpandCore] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [booted, setBooted] = useState(false);
  const [bootLeaving, setBootLeaving] = useState(false);
  // Coordination refs: prevent the voice pipeline and the text pipeline from racing
  const busyRef = useRef(0); // text asks in flight
  const genRef = useRef(0); // invalidated when voice takes over

  // ---- Cinematic boot timeline ----
  useEffect(() => {
    if (!store.settings.bootSequence) {
      setBooted(true);
      setBootLeaving(true);
      return;
    }
    const t1 = window.setTimeout(() => setBooted(true), 2950);
    const t2 = window.setTimeout(() => setBootLeaving(true), 3400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ambient notification shortly after boot — gives the bell a first badge
  useEffect(() => {
    const t = window.setTimeout(() => {
      store.addNotification({
        title: 'Daily digest compiled',
        body: 'Your evening report is ready — 23 messages, 2 calendar conflicts resolved.',
        kind: 'info',
      });
    }, 52_000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const telemetry = useTelemetry(
    useCallback(() => {
      store.addNotification({
        title: 'Workload spike balanced',
        body: 'Core 2 reached 84% load — the scheduler redistributed tasks automatically.',
        kind: 'alert',
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  // ---- Voice pipeline (renders before `ask` uses its cancel) ----
  const voice = useVoice({
    ttsEnabled: store.settings.tts,
    soundEnabled: store.settings.sound === 'on',
    onComplete: ({ userMessage, assistantMessages }) => {
      genRef.current += 1; // any in-flight text ask is abandoned
      setMessages((prev) => [...prev, userMessage, ...assistantMessages]);
      store.setView('chat');
    },
  });

  // Mirror voice phase into the global AI mode.
  // Text asks set mode themselves; the mirror only resets voice-originated modes.
  const voiceDrivenRef = useRef(false);
  useEffect(() => {
    const p = voice.phase;
    if (p === 'listening') {
      genRef.current += 1;
      voiceDrivenRef.current = true;
      store.setMode('listening');
    } else if (p === 'processing') {
      voiceDrivenRef.current = true;
      store.setMode('thinking');
    } else if (p === 'speaking') {
      voiceDrivenRef.current = true;
      store.setMode('speaking');
    } else if (voiceDrivenRef.current && busyRef.current === 0) {
      voiceDrivenRef.current = false;
      store.setMode('idle');
    }
  }, [voice.phase, store]);

  // ---- Answering pipeline (shared by Home + Chat) ----
  const ask = useCallback(
    async (text: string, opts?: { stay?: boolean }) => {
      const gen = genRef.current;
      busyRef.current += 1;
      stopSpeech();
      voice.cancel();
      store.setMode('thinking');
      sfx.send();
      const userMessage: ChatMessage = {
        id: uid(),
        role: 'user',
        type: 'text',
        text,
        timestamp: Date.now(),
        tokens: `${Math.max(1, Math.round(text.length / 42) / 10)}k`,
      };
      setMessages((prev) => [...prev, userMessage]);
      if (!opts?.stay) store.setView('chat');
      try {
        const res = await core.answer(text);
        if (gen !== genRef.current) return; // voice took over — discard
        setMessages((prev) => [...prev, ...responseToMessages(res)]);
        store.setMode('speaking');
        if (store.settings.tts) speakAloud(res.spoken);
        const est = Math.min(11_000, 1800 + res.spoken.length * 58);
        window.setTimeout(() => {
          store.setMode((m) => (m === 'speaking' ? 'idle' : m));
        }, est);
      } catch {
        store.setMode('idle');
      } finally {
        busyRef.current = Math.max(0, busyRef.current - 1);
      }
    },
    [store, voice],
  );

  // ---- Quick actions ----
  const focusProtocol = useCallback(() => {
    sfx.notify();
    store.setMode('processing');
    store.addNotification({
      title: 'Focus protocol engaged',
      body: 'Non-critical notifications silenced for 90 minutes. Critical alerts will still reach you.',
      kind: 'success',
    });
    push({ title: 'Focus mode active', body: 'Silenced non-critical signals for 90 minutes.' });
    window.setTimeout(() => store.setMode((m) => (m === 'processing' ? 'idle' : m)), 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onQuick = useCallback(
    (id: string) => {
      switch (id) {
        case 'summarize':
          ask('Summarize my day');
          break;
        case 'tasks':
          ask('Check my tasks');
          break;
        case 'calendar':
          ask("What's on my calendar?");
          break;
        case 'brief':
          ask('Prepare me for the meeting');
          break;
        case 'workspace':
          sfx.navigate();
          store.setView('projects');
          break;
        case 'focus':
          focusProtocol();
          break;
      }
    },
    [ask, focusProtocol, store],
  );

  // ---- Command palette ----
  const onPalette = useCallback(
    (action: PaletteAction) => {
      switch (action.kind) {
        case 'view':
          sfx.navigate();
          store.setView(action.view);
          break;
        case 'voice':
          store.setView('home');
          window.setTimeout(() => voice.startListening(), 420);
          break;
        case 'ask':
          ask(action.text);
          break;
        case 'summarize':
          ask('Summarize my day');
          break;
        case 'focus':
          focusProtocol();
          break;
        case 'intel':
          store.setShowIntel((v) => !v);
          break;
        case 'sound': {
          const on = store.settings.sound !== 'on';
          store.updateSettings({ sound: on ? 'on' : 'off' });
          push({ title: on ? 'Sound effects enabled' : 'Sound effects muted' });
          break;
        }
      }
    },
    [ask, focusProtocol, push, store, voice],
  );

  // ---- Hotkeys ----
  useHotkeys(
    {
      'mod+k': () => store.setShowPalette(true),
      'mod+1': () => store.setView('home'),
      'mod+2': () => store.setView('chat'),
      'mod+3': () => store.setView('projects'),
      'mod+4': () => store.setView('memory'),
      'mod+5': () => store.setView('tasks'),
      'mod+6': () => store.setView('system'),
      'mod+7': () => store.setView('settings'),
      v: () => {
        if (!store.showPalette) voice.toggle();
      },
    },
    booted && !bootLeaving,
  );

  // Close overlays on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (store.showPalette) store.setShowPalette(false);
      else if (store.showNotifs) store.setShowNotifs(false);
      else if (store.showProfile) store.setShowProfile(false);
      else if (store.showQuickPrefs) store.setShowQuickPrefs(false);
      else if (expandCore) setExpandCore(false);
      else if (mobileNav) setMobileNav(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [store, expandCore, mobileNav]);

  // Quiet uptime heartbeat — a small easter egg in devtools
  useInterval(() => {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug('[JARVIS] heartbeat · all systems nominal');
    }
  }, 60_000);

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <Atmosphere reduceMotion={!store.settings.ambientMotion} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={bootLeaving ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-30"
      >
        <TopBar store={store} onToggleMobileNav={() => setMobileNav((v) => !v)} />
      </motion.div>

      <div className="relative flex min-h-0 flex-1">
        <motion.div
          initial={{ opacity: 0, x: -14 }}
          animate={bootLeaving ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="hidden shrink-0 lg:block"
        >
          <Sidebar instance="desktop" store={store} mobileOpen={mobileNav} onCloseMobile={() => setMobileNav(false)} />
        </motion.div>
        <div className="lg:hidden">
          <Sidebar instance="mobile" store={store} mobileOpen={mobileNav} onCloseMobile={() => setMobileNav(false)} />
        </div>

        <main className="relative min-w-0 flex-1">
          {bootLeaving ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={store.view}
                initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                {store.view === 'home' && (
                  <HomeView
                    store={store}
                    voice={voice}
                    telemetry={telemetry}
                    onAsk={(t) => ask(t)}
                    onQuick={onQuick}
                    expandCore={expandCore}
                    setExpandCore={setExpandCore}
                  />
                )}
                {store.view === 'chat' && <ChatView store={store} messages={messages} voice={voice} onSend={(t) => ask(t, { stay: true })} />}
                {store.view === 'tasks' && <TasksView pushToast={push} />}
                {store.view === 'memory' && <MemoryView pushToast={push} />}
                {store.view === 'projects' && <ProjectsView pushToast={push} />}
                {store.view === 'system' && <SystemView telemetry={telemetry} pushToast={push} />}
                {store.view === 'settings' && <SettingsView store={store} pushToast={push} />}
              </motion.div>
            </AnimatePresence>
          ) : (
            /* Empty stage while the boot overlay owns the screen */
            <div className="h-full" />
          )}
        </main>

        <IntelligencePanel store={store} telemetry={telemetry} />
      </div>

      {/* Overlays */}
      <CommandPalette store={store} onRun={onPalette} />
      <Toasts toasts={toasts} onDismiss={dismiss} />

      <AnimatePresence>{!bootLeaving && <BootOverlay booted={booted} />}</AnimatePresence>
    </div>
  );
}
