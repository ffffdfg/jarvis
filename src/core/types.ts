/* ============================================================================
   JARVIS — Core domain types
   ========================================================================== */

/** Behavioural state of the assistant. Drives the orb's visual identity. */
export type JarvisState =
  | 'BOOTING'
  | 'IDLE'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'GESTURE'
  | 'ALERT'
  | 'VISION'
  | 'SYSTEM_CONTROL';

/** Spatial workspaces. Not routes — each is a composition around the orb. */
export type ViewId = 'home' | 'system' | 'memory' | 'vision' | 'music' | 'files' | 'settings';

export type GestureId =
  | 'open_palm'
  | 'pinch'
  | 'swipe_left'
  | 'swipe_right'
  | 'swipe_up'
  | 'swipe_down'
  | 'two_finger_pinch'
  | 'fist'
  | 'point'
  | 'rotate'
  | 'palm_hold';

export interface GestureEvent {
  id: GestureId;
  /** 0..1 detector confidence — surfaced in the tracking HUD. */
  confidence: number;
  /** Normalised hand centroid in viewport space (0..1). */
  position: { x: number; y: number };
  /** Extra payload: zoom delta, rotation radians, etc. */
  value?: number;
  source: 'pointer' | 'keyboard' | 'synthetic';
  at: number;
}

export interface HandFrame {
  /** 21 landmarks, normalised to the tracking box (0..1, y-down). */
  landmarks: Array<{ x: number; y: number; z: number }>;
  gesture: GestureId | null;
  confidence: number;
  /** Hand centroid in viewport space (0..1). */
  position: { x: number; y: number };
  /** Palm roll in radians, used by `rotate`. */
  roll: number;
  tracked: boolean;
}

export type SpeakerRole = 'user' | 'jarvis' | 'system';

export interface TranscriptEntry {
  id: string;
  role: SpeakerRole;
  text: string;
  at: number;
  /** True while the text is still being streamed in. */
  streaming?: boolean;
}

export type NotificationTone = 'info' | 'success' | 'warn' | 'alert';

export interface JarvisNotification {
  id: string;
  title: string;
  body: string;
  tone: NotificationTone;
  at: number;
  /** ms before auto-dismiss; 0 pins it. */
  ttl: number;
  read?: boolean;
}

/** Result of interpreting a command. Actions only ever drive the UI. */
export interface AIAction {
  type:
    | 'navigate'
    | 'gesture_mode'
    | 'notify'
    | 'music'
    | 'system'
    | 'vision'
    | 'scan'
    | 'theme'
    | 'none';
  payload?: Record<string, unknown>;
}

export interface AIResponse {
  /** Spoken reply text, streamed to the caption layer. */
  reply: string;
  actions: AIAction[];
  /** Simulated deliberation time in ms. */
  latency: number;
  /** Optional structured attachment rendered in a contextual panel. */
  attachment?: { kind: 'weather' | 'calendar' | 'diagnostic'; data: Record<string, unknown> };
}

export interface Telemetry {
  cpu: number;
  memory: number;
  gpu: number;
  network: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  latencyMs: number;
  uptimeSec: number;
  coreTemp: number;
  throughput: number;
}

export interface DetectedObject {
  id: string;
  label: string;
  confidence: number;
  /** Normalised box within the vision frame. */
  box: { x: number; y: number; w: number; h: number };
  /** Slight positional jitter target, for lively tracking. */
  drift: { x: number; y: number };
}

export interface MemoryNode {
  id: string;
  label: string;
  cluster: MemoryClusterId;
  detail: string;
  strength: number;
  /** Layout position, normalised (-1..1) around the memory core. */
  pos: { x: number; y: number };
  at: number;
}

export type MemoryClusterId = 'preferences' | 'projects' | 'people' | 'dates' | 'conversations';

export interface MemoryCluster {
  id: MemoryClusterId;
  label: string;
  hue: number;
  count: number;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  /** Two-stop gradient used for the generated artwork. */
  art: [string, string];
}

export interface SystemToggle {
  id: string;
  label: string;
  value: boolean;
  detail: string;
}

export interface SystemSlider {
  id: string;
  label: string;
  value: number;
  unit?: string;
}

export interface FileNode {
  id: string;
  name: string;
  kind: 'folder' | 'doc' | 'image' | 'code' | 'audio' | 'archive';
  size: string;
  modified: string;
  items?: number;
}

export type QualityTier = 'ultra' | 'high' | 'balanced' | 'efficient';
