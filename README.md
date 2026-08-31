# JARVIS — Personal AI Operating System

A premium, frontend-only JARVIS-inspired AI assistant interface. It is designed to feel like a
next-generation personal AI operating system — cinematic, precise, and alive — not a chatbot.

![stack](https://img.shields.io/badge/react-19-4fe3ff) ![stack](https://img.shields.io/badge/typescript-5-4fe3ff) ![stack](https://img.shields.io/badge/vite-6-4fe3ff) ![stack](https://img.shields.io/badge/tailwind-4-4fe3ff)

## Highlights

- **Central AI Core** — a layered, state-reactive visualizer (concentric geometry, orbiting nodes,
  scanning arcs, audio-reactive bar ring, volumetric glow) with five distinct states:
  idle · listening · thinking · speaking · processing
- **Voice interaction** — fully simulated pipeline: `IDLE → LISTENING → PROCESSING → SPEAKING`,
  live transcription flow, waveforms, optional spoken responses (Web Speech API, no network)
- **Conversation workspace** — timeline-based sessions with briefing/task/calendar/summary
  response cards, typing indicators and voice-playback controls
- **Command palette** (`⌘K`) — fuzzy filtering, keyboard navigation, cinematic overlay
- **Intelligence panel** — system status, today, tasks, AI activity and live context
- **Pages** — Home, Conversations, Projects, Memory (knowledge graph), Tasks (kanban),
  System (telemetry + diagnostics), Settings
- **Mock intelligence** — a local intent engine answers greetings, meeting briefings, day
  summaries, tasks, calendar, focus mode, memory and system queries with deterministic data
- **Cinematic boot sequence**, atmospheric background (aurora drift, grid, dust, grain),
  subtle synthesized UI sounds, live clock, rotating coordinates and other quiet easter eggs
- **Responsive** — desktop-first, with a drawer nav, stacked context and preserved core on mobile

## Tech

React 19 · TypeScript · Vite · Tailwind CSS 4 · Motion · Lucide

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
npm run smoke    # SSR smoke test — renders every surface without a browser
```

## Structure

```
src/
  components/   JarvisShell pieces: AiOrb, TopBar, Sidebar, CommandPalette, VoiceInput, ...
  views/        Home, Chat, Tasks, Memory, System, Settings, Projects
  ui/           GlassPanel, Gauge, MeterBar, Waveform, Toasts, Toggle, StatusDot, ...
  hooks/        useVoice, useTelemetry, useHotkeys, useInterval, useToasts
  state/        UI store (mode, view, panels, notifications, settings)
  data/         mock calendar, tasks, projects, memory, transcript
  lib/          jarvisCore (mock AI engine), simTime, sfx, utils
```

Everything is simulated locally — no backend, no network calls, no real audio capture.
