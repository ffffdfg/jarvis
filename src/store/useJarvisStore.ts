/* ============================================================================
   JARVIS — Central store
   Holds only *discrete* state: machine state, active view, panels, transcript,
   settings. Continuous signals live in the render bus, never here — that split
   is what keeps the interface at 60 fps while React stays idle.
   ========================================================================== */

import { create } from 'zustand';
import { resolveTransition } from '../core/machine';
import type {
  JarvisNotification,
  JarvisState,
  NotificationTone,
  QualityTier,
  TranscriptEntry,
  ViewId,
} from '../core/types';
import { emit } from '../core/bus';
import { impulse } from '../core/renderBus';

export type AccentId = 'blue' | 'cyan' | 'violet' | 'amber' | 'mint';

export interface Settings {
  accent: AccentId;
  reducedMotion: boolean;
  highContrast: boolean;
  reticle: boolean;
  quality: QualityTier;
  ambientSound: boolean;
  captions: boolean;
  density: 'comfortable' | 'compact';
}

const DEFAULT_SETTINGS: Settings = {
  accent: 'blue',
  reducedMotion: false,
  highContrast: false,
  reticle: true,
  quality: 'high',
  ambientSound: false,
  captions: true,
  density: 'comfortable',
};

interface JarvisStore {
  /* --- machine --- */
  state: JarvisState;
  prevState: JarvisState;
  setState: (s: JarvisState) => void;
  /** Return to the state implied by the current view once a burst ends. */
  settle: () => void;

  /* --- boot --- */
  booted: boolean;
  finishBoot: () => void;

  /* --- navigation --- */
  view: ViewId;
  setView: (v: ViewId) => void;
  cycleView: (dir: 1 | -1) => void;
  radialOpen: boolean;
  setRadial: (open: boolean) => void;
  commandDeckOpen: boolean;
  setCommandDeck: (open: boolean) => void;

  /* --- conversation --- */
  transcript: TranscriptEntry[];
  liveUser: string;
  liveJarvis: string;
  setLiveUser: (t: string) => void;
  setLiveJarvis: (t: string) => void;
  commit: (role: TranscriptEntry['role'], text: string) => void;
  clearTranscript: () => void;
  transcriptOpen: boolean;
  setTranscriptOpen: (o: boolean) => void;

  /* --- gesture --- */
  gestureMode: boolean;
  setGestureMode: (on: boolean) => void;
  lastGesture: { id: string; label: string; at: number } | null;
  setLastGesture: (g: { id: string; label: string } | null) => void;

  /* --- vision --- */
  visionActive: boolean;
  setVisionActive: (on: boolean) => void;

  /* --- notifications --- */
  notifications: JarvisNotification[];
  notify: (n: Omit<JarvisNotification, 'id' | 'at'> & Partial<Pick<JarvisNotification, 'id' | 'at'>>) => void;
  dismiss: (id: string) => void;
  markAllRead: () => void;
  notificationCenterOpen: boolean;
  setNotificationCenter: (o: boolean) => void;

  /* --- contextual panels --- */
  panels: string[];
  showPanel: (id: string) => void;
  hidePanel: (id: string) => void;
  togglePanel: (id: string) => void;

  /* --- settings --- */
  settings: Settings;
  set: <K extends keyof Settings>(k: K, v: Settings[K]) => void;

  /* --- misc --- */
  scanning: boolean;
  setScanning: (s: boolean) => void;
  focusMode: boolean;
  setFocusMode: (f: boolean) => void;
}

let nid = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(nid++).toString(36)}`;

/** The state a view idles in when nothing else is happening. */
const VIEW_STATE: Record<ViewId, JarvisState> = {
  home: 'IDLE',
  system: 'SYSTEM_CONTROL',
  memory: 'IDLE',
  vision: 'VISION',
  music: 'IDLE',
  files: 'IDLE',
  settings: 'IDLE',
};

export const VIEW_ORDER: ViewId[] = ['home', 'system', 'memory', 'vision', 'music', 'files', 'settings'];

function loadSettings(): Settings {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem('jarvis.settings');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persist(s: Settings): void {
  try {
    localStorage.setItem('jarvis.settings', JSON.stringify(s));
  } catch {
    /* storage unavailable — settings stay in-memory */
  }
}

export const useJarvisStore = create<JarvisStore>((set, get) => ({
  state: 'BOOTING',
  prevState: 'BOOTING',
  setState: (s) =>
    set((st) => {
      const next = resolveTransition(st.state, s);
      if (next === st.state) return st;
      return { state: next, prevState: st.state };
    }),
  settle: () => {
    const { view, gestureMode, visionActive } = get();
    let target: JarvisState = VIEW_STATE[view];
    if (view === 'vision' && !visionActive) target = 'IDLE';
    if (target === 'IDLE' && gestureMode) target = 'GESTURE';
    set((st) => ({ state: resolveTransition(st.state, target), prevState: st.state }));
  },

  booted: false,
  finishBoot: () => set({ booted: true, state: 'IDLE', prevState: 'BOOTING' }),

  view: 'home',
  setView: (v) => {
    const cur = get().view;
    if (cur === v) return;
    set({ view: v, radialOpen: false });
    emit('ui:navigate', { view: v });
    impulse(0.5);
    // Vision is a live subsystem: entering the view arms it, leaving disarms.
    if (v === 'vision') get().setVisionActive(true);
    else if (cur === 'vision') get().setVisionActive(false);
    get().settle();
  },
  cycleView: (dir) => {
    const cur = get().view;
    const i = VIEW_ORDER.indexOf(cur);
    const next = VIEW_ORDER[(i + dir + VIEW_ORDER.length) % VIEW_ORDER.length];
    get().setView(next);
  },
  radialOpen: false,
  setRadial: (open) => {
    set({ radialOpen: open });
    emit('ui:radial', { open });
    if (open) impulse(0.4);
  },
  commandDeckOpen: false,
  setCommandDeck: (open) => set({ commandDeckOpen: open }),

  transcript: [],
  liveUser: '',
  liveJarvis: '',
  setLiveUser: (t) => set({ liveUser: t }),
  setLiveJarvis: (t) => set({ liveJarvis: t }),
  commit: (role, text) =>
    set((st) => ({
      transcript: [...st.transcript, { id: uid('tr'), role, text, at: Date.now() }].slice(-60),
    })),
  clearTranscript: () => set({ transcript: [], liveUser: '', liveJarvis: '' }),
  transcriptOpen: false,
  setTranscriptOpen: (o) => set({ transcriptOpen: o }),

  gestureMode: false,
  setGestureMode: (on) => {
    set({ gestureMode: on });
    if (!on) set({ lastGesture: null });
    get().settle();
  },
  lastGesture: null,
  setLastGesture: (g) => set({ lastGesture: g ? { ...g, at: Date.now() } : null }),

  visionActive: false,
  setVisionActive: (on) => {
    set({ visionActive: on });
    get().settle();
  },

  notifications: [],
  notify: (n) => {
    const full: JarvisNotification = {
      id: n.id ?? uid('ntf'),
      at: n.at ?? Date.now(),
      title: n.title,
      body: n.body,
      tone: n.tone,
      ttl: n.ttl,
    };
    set((st) => ({ notifications: [full, ...st.notifications].slice(0, 24) }));
    emit('notify:push', full);
    impulse(full.tone === 'alert' ? 1.1 : 0.55);
    if (full.tone === 'alert') {
      const st = get();
      st.setState('ALERT');
      setTimeout(() => get().settle(), 2600);
    }
  },
  dismiss: (id) => set((st) => ({ notifications: st.notifications.filter((n) => n.id !== id) })),
  markAllRead: () =>
    set((st) => ({ notifications: st.notifications.map((n) => ({ ...n, read: true })) })),
  notificationCenterOpen: false,
  setNotificationCenter: (o) => {
    set({ notificationCenterOpen: o });
    if (o) get().markAllRead();
  },

  panels: [],
  showPanel: (id) => set((st) => (st.panels.includes(id) ? st : { panels: [...st.panels, id] })),
  hidePanel: (id) => set((st) => ({ panels: st.panels.filter((p) => p !== id) })),
  togglePanel: (id) =>
    set((st) => ({
      panels: st.panels.includes(id) ? st.panels.filter((p) => p !== id) : [...st.panels, id],
    })),

  settings: loadSettings(),
  set: (k, v) =>
    set((st) => {
      const next = { ...st.settings, [k]: v };
      persist(next);
      return { settings: next };
    }),

  scanning: false,
  setScanning: (s) => set({ scanning: s }),
  focusMode: false,
  setFocusMode: (f) => set({ focusMode: f }),
}));

/** Convenience helper used by services that shouldn't import the hook. */
export function pushNotification(
  title: string,
  body: string,
  tone: NotificationTone = 'info',
  ttl = 6000,
): void {
  useJarvisStore.getState().notify({ title, body, tone, ttl });
}
