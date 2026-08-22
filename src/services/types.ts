/* ============================================================================
   JARVIS — Service contracts
   These interfaces are the seam between the interface layer and any real
   backend. The shipped implementations are mocks; a production build swaps in
   Ollama / Whisper / MediaPipe / OS bridges without touching a component.
   ========================================================================== */

import type {
  AIResponse,
  DetectedObject,
  FileNode,
  MemoryCluster,
  MemoryNode,
  SystemSlider,
  SystemToggle,
  Telemetry,
  Track,
} from '../core/types';

export interface AIService {
  /** Interpret an utterance and return a reply plus UI actions. */
  ask(prompt: string, context?: { view: string }): Promise<AIResponse>;
  /** Stream a reply token-by-token. Returns a cancel function. */
  stream(
    prompt: string,
    onChunk: (chunk: string, done: boolean) => void,
    context?: { view: string },
  ): () => void;
  /** Autocomplete suggestions for the command line. */
  suggest(partial: string): string[];
}

export interface VoiceService {
  /** Begin capture. Emits `voice:partial`, `voice:level`, then `voice:final`. */
  listen(opts?: { utterance?: string }): void;
  stop(): void;
  cancel(): void;
  /** Speak text — drives the TTS envelope used by the orb. */
  speak(text: string, onEnd?: () => void): void;
  shutUp(): void;
  readonly isListening: boolean;
  readonly isSpeaking: boolean;
}

export interface GestureService {
  enable(): void;
  disable(): void;
  readonly enabled: boolean;
  /** Inject a gesture manually — used by keyboard fallback and demos. */
  dispatch(id: string, value?: number): void;
}

export interface VisionService {
  start(): void;
  stop(): void;
  readonly active: boolean;
  subscribe(fn: (objects: DetectedObject[]) => void): () => void;
  /** Trigger a one-shot scene analysis sweep. */
  analyze(): Promise<{ summary: string; objects: DetectedObject[] }>;
}

export interface SystemService {
  subscribeTelemetry(fn: (t: Telemetry) => void): () => void;
  getToggles(): SystemToggle[];
  setToggle(id: string, value: boolean): SystemToggle[];
  getSliders(): SystemSlider[];
  setSlider(id: string, value: number): SystemSlider[];
  getFiles(path?: string): FileNode[];
  runDiagnostic(): Promise<{ label: string; value: string; ok: boolean }[]>;
}

export interface MemoryService {
  getClusters(): MemoryCluster[];
  getNodes(): MemoryNode[];
  search(q: string): MemoryNode[];
}

export interface MusicService {
  getQueue(): Track[];
  subscribe(fn: (s: MusicState) => void): () => void;
  play(): void;
  pause(): void;
  toggle(): void;
  next(): void;
  prev(): void;
  seek(ratio: number): void;
  setVolume(v: number): void;
}

export interface MusicState {
  track: Track;
  index: number;
  playing: boolean;
  positionSec: number;
  volume: number;
}
