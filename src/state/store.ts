import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';

export type AiMode = 'idle' | 'listening' | 'thinking' | 'speaking' | 'processing';
export type View = 'home' | 'chat' | 'projects' | 'memory' | 'tasks' | 'system' | 'settings';
export type SoundPref = 'on' | 'off';

export interface SettingsState {
  sound: SoundPref;
  tts: boolean;
  accent: string;
  statusPill: boolean;
  ambientMotion: boolean;
  bootSequence: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  body: string;
  kind: 'info' | 'alert' | 'success';
  read: boolean;
  time: number;
}

export interface UiStore {
  booted: boolean;
  setBooted: Dispatch<SetStateAction<boolean>>;
  mode: AiMode;
  setMode: Dispatch<SetStateAction<AiMode>>;
  view: View;
  setView: Dispatch<SetStateAction<View>>;
  expandNav: boolean;
  setExpandNav: Dispatch<SetStateAction<boolean>>;
  showIntel: boolean;
  setShowIntel: Dispatch<SetStateAction<boolean>>;
  showPalette: boolean;
  setShowPalette: Dispatch<SetStateAction<boolean>>;
  showNotifs: boolean;
  setShowNotifs: Dispatch<SetStateAction<boolean>>;
  showProfile: boolean;
  setShowProfile: Dispatch<SetStateAction<boolean>>;
  showQuickPrefs: boolean;
  setShowQuickPrefs: Dispatch<SetStateAction<boolean>>;
  notifications: NotificationItem[];
  addNotification: (n: Omit<NotificationItem, 'id' | 'read' | 'time'>) => void;
  markAllRead: () => void;
  dismissNotification: (id: number) => void;
  settings: SettingsState;
  updateSettings: (patch: Partial<SettingsState>) => void;
}

/** Ambient store object — populated once by the app via `attachStore`. */
export const store: UiStore = {
  booted: false,
  setBooted: () => {},
  mode: 'idle',
  setMode: () => {},
  view: 'home',
  setView: () => {},
  expandNav: false,
  setExpandNav: () => {},
  showIntel: false,
  setShowIntel: () => {},
  showPalette: false,
  setShowPalette: () => {},
  showNotifs: false,
  setShowNotifs: () => {},
  showProfile: false,
  setShowProfile: () => {},
  showQuickPrefs: false,
  setShowQuickPrefs: () => {},
  notifications: [],
  addNotification: () => {},
  markAllRead: () => {},
  dismissNotification: () => {},
  settings: { sound: 'on', tts: true, accent: 'cyan', statusPill: true, ambientMotion: true, bootSequence: true },
  updateSettings: () => {},
};

export function createUiStore(): UiStore {
  const [booted, setBooted] = useState(false);
  const [mode, setMode] = useState<AiMode>('idle');
  const [view, setView] = useState<View>('home');
  const [expandNav, setExpandNav] = useState(false);
  const [showIntel, setShowIntel] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showQuickPrefs, setShowQuickPrefs] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<SettingsState>({
    sound: 'on',
    tts: true,
    accent: 'cyan',
    statusPill: true,
    ambientMotion: true,
    bootSequence: true,
  });

  const addNotification = useCallback((n: Omit<NotificationItem, 'id' | 'read' | 'time'>) => {
    setNotifications((prev) => [{ ...n, id: Date.now() + Math.random(), read: false, time: Date.now() }, ...prev].slice(0, 8));
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const dismissNotification = useCallback((id: number) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    booted,
    setBooted,
    mode,
    setMode,
    view,
    setView,
    expandNav,
    setExpandNav,
    showIntel,
    setShowIntel,
    showPalette,
    setShowPalette,
    showNotifs,
    setShowNotifs,
    showProfile,
    setShowProfile,
    showQuickPrefs,
    setShowQuickPrefs,
    notifications,
    addNotification,
    markAllRead,
    dismissNotification,
    settings,
    updateSettings,
  };
}

/** Attach a live store instance to the global `store` object for non-hook modules. */
export function attachStore(storeInstance: UiStore): void {
  Object.assign(store, storeInstance);
}
