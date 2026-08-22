# JARVIS

A voice-first, gesture-controlled holographic interface — built as a **UI prototype**.

Every intelligent subsystem (language, speech recognition, synthesis, hand tracking, vision,
system access) is **simulated by a mock service behind a typed contract**. There is no LLM, no
backend, no database, no real automation. The point is the interaction layer: what a personal AI
operating environment should *feel* like.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm test         # logic + layout + mount + interaction-flow suites
```

---

## What it is

The screen is not a dashboard and not a chat window. It is a **stage** with a single luminous orb
at its centre. The orb is the system: it breathes when idle, sharpens when listening, churns when
thinking, and pulses with the cadence of speech. Workspaces compose *around* it — the orb never
unmounts, it retreats into a compact berth beneath the status bar and the workspace opens below.

Conversation appears as floating typography near the orb, not as message bubbles. Navigation is
radial, not a sidebar. Telemetry is etched into the periphery in 8–10px type. Nothing competes
with the centre.

---

## Architecture

```
src/
├── core/            state machine · event bus · render bus · domain types
├── services/        mock AI · voice · gesture · vision · system · memory · music
├── store/           zustand store (discrete state only)
├── hooks/           conversation orchestration · gesture binding · layout · theme · ambient life
├── components/      orb (WebGL) · panels · HUDs · overlays · views
├── styles/          design tokens · global substrate
└── app/             shell + stage composition
```

### The performance split

The single most important decision in this codebase: **continuous signals never touch React**.

- `core/renderBus.ts` owns one `requestAnimationFrame` loop and a mutable `frame` object holding
  audio envelopes, pointer position, hand tracking, orb energy, FPS.
- The WebGL orb, waveforms, sparklines, memory field, and reticle all read `frame` directly and
  write via transforms or canvas — zero re-renders at 60 fps.
- The zustand store holds only **discrete** state: machine state, active view, transcript,
  settings. It changes on human timescales.

That split is why the interface holds frame rate with a raymarched orb, a particle field, a
memory constellation and live telemetry all on screen at once.

### State machine

`core/machine.ts` defines an explicit transition table. Every state change funnels through
`resolveTransition`, so illegal jumps are impossible.

```
BOOTING → IDLE → LISTENING → THINKING → SPEAKING → IDLE
                     ↕
        GESTURE · VISION · SYSTEM_CONTROL · ALERT
```

Each state also carries an `OrbProfile` — intensity, spin, turbulence, density, glow, breath, hue
shift, spread. The renderer *eases* toward the target profile every frame with per-channel time
constants (luminance settles fast, geometry slowly), so a state change reads as a physical system
settling rather than a class swap.

### The orb

`components/JarvisOrb/orb.frag.ts` is a single-pass GLSL fragment shader rendering: a
domain-warped noise core with a fresnel shell, translucent middle shells, three holographic rings
on independent axes, an analytically-resolved orbiting particle field, expanding energy waves
driven by the speech envelope, volumetric bloom, and projection artefacts (scanline, grain).

Particle and octave budgets scale with `frame.quality`, which an adaptive governor lowers when FPS
sags and restores slowly with hysteresis. A Canvas2D fallback renders the same silhouette where
WebGL2 is unavailable.

---

## Interaction

### Voice

Space is push-to-talk; `/` focuses the text field. The mock recogniser streams partial transcripts
and an amplitude envelope, then emits a final result. Intent matching drives UI-only actions.

### Gesture

Eleven canonical poses, each with a pointer mapping and a keyboard fallback:

| Gesture | Pointer | Action |
|---|---|---|
| Open palm | — | Engage gesture mode |
| Pinch | Click | Select |
| Point | Move | Move holographic cursor |
| Swipe ←/→ | Horizontal flick | Previous / next workspace |
| Swipe ↑/↓ | Vertical flick | Command deck / dismiss |
| Two-finger pinch | Wheel | Zoom |
| Fist | Right-click | Pause interaction |
| Rotate hand | Alt + move | Rotate elements |
| Palm hold | Rest 700 ms | Contextual radial menu |

A synthetic 21-landmark skeleton is rendered live in the tracking HUD. Gesture inference is
suppressed over real controls, so dragging a slider is never mistaken for a swipe.

### Keyboard

`Space` talk · `/` type · `R` radial · `G` gestures · `K` command deck · `N` notifications
· `T` transcript · `F` fullscreen · `1–7` workspaces · `←/→` cycle · `Esc` back

Every gesture-only capability is reachable without a hand. That is the accessibility contract.

---

## Connecting real services

Implement the interface in `services/types.ts` and swap the export in `services/index.ts`:

```ts
// services/index.ts
export { ollamaService as ai } from './ollamaService';
```

The contracts were designed against real backends — `AIService.stream` matches token streaming,
`GestureService` emits MediaPipe-standard landmarks, `VisionService` returns normalised detection
boxes. No component imports a mock directly.

---

## Accessibility

High-contrast mode, reduced motion (honoured from the OS and toggleable in-app), visible focus
rings throughout, ARIA roles on every custom control (sliders, switches, menus), live regions for
captions and notifications, and full keyboard operation. Reduced motion stops ambient loops while
preserving state legibility through opacity and colour.

---

## Testing

No browser is available in the build sandbox, so verification is done at the seams:

| Suite | Covers |
|---|---|
| `test:logic` | State machine transitions, profile/copy completeness, no dead ends |
| `test:layout` | Composition arithmetic at 720p → 4K → ultrawide; orb berth, HUD collisions, usable canvas |
| `test:mount` | Real `<App/>` rendered in jsdom; fails on any console error (also exercises the Canvas2D fallback) |
| `test:flows` | Boot, navigation, intent routing, full voice cycle, gesture dispatch, transport, vision, alert escalation, persistence |

---

## Notes

Simulated data is deliberately plausible rather than whimsical — the interface should read as a
system that has genuinely been in use. Telemetry drifts with correlated noise (CPU spikes pull
memory and temperature with them) instead of jittering randomly, and ambient events fire every
45–95 seconds so the system feels inhabited without demanding attention.
