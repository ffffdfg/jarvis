/* ============================================================================
   JARVIS — Simulated corpora
   Static seed data for the demo. Deliberately plausible rather than whimsical:
   the interface should read as a system that has genuinely been in use.
   ========================================================================== */

import type {
  FileNode,
  MemoryCluster,
  MemoryNode,
  SystemSlider,
  SystemToggle,
  Track,
} from '../core/types';

export const MEMORY_CLUSTERS: MemoryCluster[] = [
  { id: 'preferences', label: 'Preferences', hue: 205, count: 9 },
  { id: 'projects', label: 'Projects', hue: 265, count: 7 },
  { id: 'people', label: 'People', hue: 175, count: 6 },
  { id: 'dates', label: 'Important Dates', hue: 38, count: 5 },
  { id: 'conversations', label: 'Recent Conversations', hue: 220, count: 8 },
];

const RAW_NODES: Array<[MemoryNode['cluster'], string, string, number, number]> = [
  ['preferences', 'Dark interfaces only', 'Never auto-switch to light appearance.', 0.94, 26],
  ['preferences', 'Metric units', 'Temperature in °C, distance in km.', 0.71, 91],
  ['preferences', 'Espresso, no sugar', 'Ordering shortcut for the café downstairs.', 0.55, 140],
  ['preferences', 'Focus blocks 09:00–11:30', 'Suppress non-critical notifications.', 0.88, 12],
  ['preferences', 'Reduced motion off', 'Full animation quality approved on this machine.', 0.42, 210],
  ['preferences', 'Weekly review Fridays', 'Compile summary at 16:00 local.', 0.63, 40],
  ['preferences', 'Prefers concise replies', 'Two sentences unless asked to elaborate.', 0.8, 8],
  ['preferences', 'Keyboard-first', 'Offer shortcuts before pointer instructions.', 0.58, 63],
  ['preferences', 'No telemetry uploads', 'Keep diagnostics local to the workstation.', 0.9, 33],

  ['projects', 'Orbital HUD redesign', 'Holographic panel language, phase two.', 0.97, 2],
  ['projects', 'Atlas data pipeline', 'Nightly ingest, 14 sources, 2.1 TB/day.', 0.84, 19],
  ['projects', 'Quiet Hours firmware', 'Battery regression under review.', 0.66, 55],
  ['projects', 'Cartography module', 'Vector tiles, offline-first.', 0.49, 120],
  ['projects', 'Voice latency budget', 'Target sub-180 ms round trip.', 0.78, 6],
  ['projects', 'Gesture grammar v3', 'Eleven canonical hand poses.', 0.91, 1],
  ['projects', 'Archive migration', 'Cold storage cutover in Q4.', 0.38, 180],

  ['people', 'Dr. Imani Reyes', 'Systems lead. Prefers async updates.', 0.86, 4],
  ['people', 'Tomas Lindqvist', 'Hardware. Timezone CET.', 0.72, 21],
  ['people', 'Priya Raghunathan', 'Design director. Reviews Thursdays.', 0.9, 3],
  ['people', 'Kenji Watanabe', 'Acoustics consultant.', 0.51, 88],
  ['people', 'Amara Osei', 'Research. Working on gesture priors.', 0.68, 30],
  ['people', 'Marc Delacroix', 'Ops. Escalation contact after 22:00.', 0.44, 150],

  ['dates', 'Design review — 04 Sep', 'Holographic panel language sign-off.', 0.93, 5],
  ['dates', 'Imani birthday — 17 Oct', 'Reminder set 3 days prior.', 0.6, 70],
  ['dates', 'Firmware freeze — 12 Sep', 'No merges after 18:00.', 0.81, 9],
  ['dates', 'Lease renewal — 01 Nov', 'Decision needed by mid-October.', 0.57, 100],
  ['dates', 'Conference keynote — 22 Sep', 'Twenty minutes, live demo.', 0.88, 7],

  ['conversations', 'Weather briefing', 'Asked about the week ahead.', 0.35, 0.2],
  ['conversations', 'Spotify playback', 'Resumed “Deep Field” at 02:14.', 0.4, 0.5],
  ['conversations', 'Latency debugging', 'Traced a 340 ms stall to the encoder.', 0.74, 1.2],
  ['conversations', 'Calendar reshuffle', 'Moved two meetings to Thursday.', 0.52, 2.4],
  ['conversations', 'Vision test', 'Object pass on the desk scene.', 0.46, 3.1],
  ['conversations', 'Memory pruning', 'Dropped 214 stale embeddings.', 0.62, 5.5],
  ['conversations', 'Network failover', 'Switched to backup uplink for 6 min.', 0.69, 8.0],
  ['conversations', 'Ambient volume', 'Lowered output to 34%.', 0.3, 11.0],
];

const DAY = 86_400_000;

/** Deterministic hash → stable pseudo-random layout across reloads. */
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

const CLUSTER_ANCHORS: Record<MemoryNode['cluster'], { x: number; y: number }> = {
  preferences: { x: -0.62, y: -0.34 },
  projects: { x: 0.58, y: -0.42 },
  people: { x: 0.7, y: 0.3 },
  dates: { x: -0.12, y: 0.66 },
  conversations: { x: -0.74, y: 0.34 },
};

export const MEMORY_NODES: MemoryNode[] = RAW_NODES.map(
  ([cluster, label, detail, strength, ageDays], i) => {
    const a = CLUSTER_ANCHORS[cluster];
    const r1 = hash01(label);
    const r2 = hash01(label + '#' + i);
    const angle = r1 * Math.PI * 2;
    const radius = 0.1 + r2 * 0.24;
    return {
      id: `mem-${i}`,
      label,
      cluster,
      detail,
      strength,
      pos: { x: a.x + Math.cos(angle) * radius, y: a.y + Math.sin(angle) * radius * 0.8 },
      at: Date.now() - ageDays * DAY,
    };
  },
);

export const TRACKS: Track[] = [
  {
    id: 't1',
    title: 'Deep Field',
    artist: 'Aurelia Vance',
    album: 'Signal Horizon',
    durationSec: 254,
    art: ['#1d4ed8', '#22d3ee'],
  },
  {
    id: 't2',
    title: 'Slow Machines',
    artist: 'Nocturne Atlas',
    album: 'Quiet Engines',
    durationSec: 312,
    art: ['#4c1d95', '#7c3aed'],
  },
  {
    id: 't3',
    title: 'Cirrus',
    artist: 'Hall & Meridian',
    album: 'Altitude',
    durationSec: 198,
    art: ['#0f766e', '#2dd4bf'],
  },
  {
    id: 't4',
    title: 'Night Cartography',
    artist: 'Ilse Brandt',
    album: 'Northbound',
    durationSec: 276,
    art: ['#7c2d12', '#f59e0b'],
  },
  {
    id: 't5',
    title: 'Parallax',
    artist: 'Yuki Sorano',
    album: 'Observatory',
    durationSec: 231,
    art: ['#1e3a8a', '#60a5fa'],
  },
];

export const SYSTEM_TOGGLES: SystemToggle[] = [
  { id: 'wifi', label: 'Wi-Fi', value: true, detail: 'HELIOS-5G · −42 dBm' },
  { id: 'bluetooth', label: 'Bluetooth', value: true, detail: '2 devices paired' },
  { id: 'dnd', label: 'Do Not Disturb', value: false, detail: 'Scheduled 22:00' },
  { id: 'nightshift', label: 'Night Shift', value: true, detail: 'Warm 3400 K' },
  { id: 'airdrop', label: 'Nearby Share', value: false, detail: 'Contacts only' },
  { id: 'lowpower', label: 'Low Power', value: false, detail: 'AC connected' },
];

export const SYSTEM_SLIDERS: SystemSlider[] = [
  { id: 'volume', label: 'Volume', value: 0.62, unit: '%' },
  { id: 'brightness', label: 'Brightness', value: 0.78, unit: '%' },
  { id: 'fan', label: 'Fan Profile', value: 0.4, unit: '%' },
  { id: 'mic', label: 'Input Gain', value: 0.55, unit: '%' },
];

export const FILES: FileNode[] = [
  { id: 'f1', name: 'Projects', kind: 'folder', size: '—', modified: '2 min ago', items: 24 },
  { id: 'f2', name: 'Captures', kind: 'folder', size: '—', modified: '1 hr ago', items: 318 },
  { id: 'f3', name: 'orbital-hud.fig', kind: 'doc', size: '48.2 MB', modified: '12 min ago' },
  { id: 'f4', name: 'gesture-grammar.ts', kind: 'code', size: '18 KB', modified: '26 min ago' },
  { id: 'f5', name: 'scan_0442.png', kind: 'image', size: '3.1 MB', modified: '1 hr ago' },
  { id: 'f6', name: 'briefing-0812.wav', kind: 'audio', size: '11.4 MB', modified: '3 hr ago' },
  { id: 'f7', name: 'atlas-ingest.log', kind: 'doc', size: '204 KB', modified: '5 hr ago' },
  { id: 'f8', name: 'archive-q3.tar.zst', kind: 'archive', size: '1.8 GB', modified: 'Yesterday' },
];

export const VISION_LABELS: Array<{ label: string; base: number }> = [
  { label: 'Person', base: 0.97 },
  { label: 'Laptop', base: 0.94 },
  { label: 'Phone', base: 0.91 },
  { label: 'Coffee Cup', base: 0.88 },
  { label: 'Monitor', base: 0.93 },
  { label: 'Keyboard', base: 0.9 },
  { label: 'Plant', base: 0.82 },
  { label: 'Notebook', base: 0.79 },
  { label: 'Headphones', base: 0.86 },
];

export const CALENDAR = [
  { time: '09:30', title: 'Systems sync', with: 'Imani, Tomas', tone: 'accent' },
  { time: '11:00', title: 'Panel language review', with: 'Priya', tone: 'violet' },
  { time: '14:15', title: 'Latency budget', with: 'Amara', tone: 'cyan' },
  { time: '16:00', title: 'Weekly compile', with: 'Solo', tone: 'accent' },
];

export const WEATHER = {
  location: 'San Francisco',
  now: 17,
  condition: 'Partly cloudy',
  high: 20,
  low: 12,
  wind: 14,
  humidity: 68,
  hourly: [16, 17, 18, 19, 20, 20, 19, 18, 17, 16, 15, 14],
};
