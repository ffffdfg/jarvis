/* ============================================================================
   JARVIS — MockAIService
   A deterministic intent matcher standing in for an LLM. It returns a reply
   plus a list of UI-only actions. Swap for a real model by implementing
   `AIService` and keeping the action vocabulary.
   ========================================================================== */

import type { AIAction, AIResponse } from '../core/types';
import type { AIService } from './types';
import { CALENDAR, WEATHER } from './mockData';

interface Intent {
  test: RegExp;
  reply: string | (() => string);
  actions: AIAction[];
  attachment?: AIResponse['attachment'];
}

const INTENTS: Intent[] = [
  {
    test: /\b(system control|open system|controls?|settings panel)\b/i,
    reply: 'Opening system control. Volume, display and network are all yours.',
    actions: [{ type: 'navigate', payload: { view: 'system' } }],
  },
  {
    test: /\b(memory|remember|recall|memories)\b/i,
    reply: 'Memory core online. Thirty-five nodes across five clusters.',
    actions: [{ type: 'navigate', payload: { view: 'memory' } }],
  },
  {
    test: /\b(vision|camera|see|look|what am i looking at)\b/i,
    reply: 'Vision system engaged. Analysing the scene now.',
    actions: [{ type: 'navigate', payload: { view: 'vision' } }, { type: 'vision', payload: { on: true } }],
  },
  {
    test: /\b(music|play|song|track|spotify)\b/i,
    reply: 'Resuming playback. Deep Field, by Aurelia Vance.',
    actions: [
      { type: 'navigate', payload: { view: 'music' } },
      { type: 'music', payload: { action: 'play' } },
    ],
  },
  {
    test: /\b(pause|stop the music|silence)\b/i,
    reply: 'Playback paused.',
    actions: [{ type: 'music', payload: { action: 'pause' } }],
  },
  {
    test: /\b(next track|skip)\b/i,
    reply: 'Skipping ahead.',
    actions: [{ type: 'music', payload: { action: 'next' } }],
  },
  {
    test: /\b(files?|documents?|folders?)\b/i,
    reply: 'File index ready. Eight items in the working set.',
    actions: [{ type: 'navigate', payload: { view: 'files' } }],
  },
  {
    test: /\b(gesture|hand control|hands?)\b/i,
    reply: 'Hand control enabled. Open palm to engage, pinch to select.',
    actions: [{ type: 'gesture_mode', payload: { on: true } }],
  },
  {
    test: /\b(notification|alerts?|messages?)\b/i,
    reply: 'You have three notifications. One is flagged important.',
    actions: [{ type: 'notify', payload: { demo: true } }],
  },
  {
    test: /\b(home|go back|dismiss|close|main)\b/i,
    reply: 'Returning to standby.',
    actions: [{ type: 'navigate', payload: { view: 'home' } }],
  },
  {
    test: /\b(settings|preferences|configure|theme)\b/i,
    reply: 'Configuration open.',
    actions: [{ type: 'navigate', payload: { view: 'settings' } }],
  },
  {
    test: /\b(diagnostic|scan|status|health|report)\b/i,
    reply: 'Running a full diagnostic sweep. All subsystems nominal.',
    actions: [{ type: 'scan' }],
  },
  {
    test: /\b(weather|forecast|temperature|rain)\b/i,
    reply: `Today will be ${WEATHER.condition.toLowerCase()}, ${WEATHER.now} degrees now, high of ${WEATHER.high}. Light wind from the west.`,
    actions: [],
    attachment: { kind: 'weather', data: WEATHER as unknown as Record<string, unknown> },
  },
  {
    test: /\b(calendar|schedule|agenda|meetings?|today)\b/i,
    reply: `Four items today. Next up: ${CALENDAR[0].title} at ${CALENDAR[0].time}.`,
    actions: [],
    attachment: { kind: 'calendar', data: { items: CALENDAR } },
  },
  {
    test: /\b(who are you|what are you|your name)\b/i,
    reply:
      'I am JARVIS — a voice and gesture interface layer. This build runs on simulated services, so everything you see is a demonstration.',
    actions: [],
  },
  {
    test: /\b(hello|hey|hi|good (morning|evening|afternoon))\b/i,
    reply: 'Good to see you. All systems are nominal and standing by.',
    actions: [],
  },
  {
    test: /\b(thank you|thanks|cheers)\b/i,
    reply: 'Any time.',
    actions: [],
  },
  {
    test: /\b(violet|purple)\b/i,
    reply: 'Shifting the accent to violet.',
    actions: [{ type: 'theme', payload: { accent: 'violet' } }],
  },
  {
    test: /\b(cyan|teal)\b/i,
    reply: 'Accent set to cyan.',
    actions: [{ type: 'theme', payload: { accent: 'cyan' } }],
  },
  {
    test: /\b(amber|orange|gold)\b/i,
    reply: 'Switching to amber.',
    actions: [{ type: 'theme', payload: { accent: 'amber' } }],
  },
  {
    test: /\b(blue|default)\b/i,
    reply: 'Back to electric blue.',
    actions: [{ type: 'theme', payload: { accent: 'blue' } }],
  },
];

const FALLBACKS = [
  'I have logged that. In this build my reasoning layer is simulated, so I can only drive the interface.',
  'Understood. That request would route to the language model in a live deployment.',
  'Noted. Try "show memory", "activate vision", or "open system control" to see the interface respond.',
];

const SUGGESTIONS = [
  'Open system control',
  'Show memory',
  'Activate vision',
  'Show music',
  'Enable gesture control',
  'Show notifications',
  'Run diagnostic',
  "What's the weather today?",
  "What's on my calendar?",
  'Go home',
];

function match(prompt: string): Intent | null {
  for (const intent of INTENTS) if (intent.test.test(prompt)) return intent;
  return null;
}

function replyFor(prompt: string): { reply: string; actions: AIAction[]; attachment?: AIResponse['attachment'] } {
  const intent = match(prompt);
  if (intent) {
    return {
      reply: typeof intent.reply === 'function' ? intent.reply() : intent.reply,
      actions: intent.actions,
      attachment: intent.attachment,
    };
  }
  const idx = Math.abs(prompt.length * 7919) % FALLBACKS.length;
  return { reply: FALLBACKS[idx], actions: [{ type: 'none' }] };
}

class MockAI implements AIService {
  async ask(prompt: string, _context?: { view: string }): Promise<AIResponse> {
    void _context;
    const { reply, actions, attachment } = replyFor(prompt);
    // Deliberation time scales mildly with prompt length — feels considered.
    const latency = 420 + Math.min(900, prompt.length * 14) + Math.random() * 260;
    await new Promise((r) => setTimeout(r, latency));
    return { reply, actions, latency, attachment };
  }

  stream(
    prompt: string,
    onChunk: (chunk: string, done: boolean) => void,
    _context?: { view: string },
  ): () => void {
    void _context;
    const { reply } = replyFor(prompt);
    const words = reply.split(' ');
    let i = 0;
    let timer = 0 as unknown as ReturnType<typeof setTimeout>;
    const step = () => {
      if (i >= words.length) {
        onChunk('', true);
        return;
      }
      onChunk((i === 0 ? '' : ' ') + words[i], false);
      i++;
      timer = setTimeout(step, 34 + Math.random() * 46);
    };
    timer = setTimeout(step, 180);
    return () => clearTimeout(timer);
  }

  suggest(partial: string): string[] {
    const q = partial.trim().toLowerCase();
    if (!q) return SUGGESTIONS.slice(0, 5);
    return SUGGESTIONS.filter((s) => s.toLowerCase().includes(q)).slice(0, 5);
  }
}

export const mockAIService: AIService = new MockAI();
export const DEMO_COMMANDS = SUGGESTIONS;
