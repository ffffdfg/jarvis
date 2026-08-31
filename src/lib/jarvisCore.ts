/**
 * Frontend-only conversational engine.
 * Simulates analysis + response generation with deterministic,
 * locally-computed content. No network, no real inference.
 */

import type { ChatMessage } from '../data/chat';
import { CALENDAR_EVENTS } from '../data/calendar';
import { TASKS, TASKS_SUMMARY } from '../data/tasks';
import { USER } from '../data/identity';
import { PROJECTS } from '../data/projects';
import { formatClock, formatTimeShort, greetingForHour, uid } from '../lib/utils';
import { meetingEndLabel, meetingStartLabel, minutesToMeeting } from './simTime';

export type Intent =
  | 'meeting'
  | 'greeting'
  | 'time'
  | 'summary'
  | 'tasks'
  | 'calendar'
  | 'focus'
  | 'memory'
  | 'system'
  | 'status'
  | 'joke'
  | 'thanks'
  | 'fallback';

export interface EngineResponse {
  messages: Omit<ChatMessage, 'id' | 'timestamp' | 'tokens'>[];
  spoken: string;
  followUps: string[];
}

function nowClock(): string {
  return formatClock(new Date());
}

function timeToMeeting(): { start: string; minutes: number } {
  return { start: meetingStartLabel(), minutes: minutesToMeeting() };
}

function detectIntent(text: string): Intent {
  const t = text.toLowerCase();
  if (/(meeting|brief|review|prepar|4:30|4.30|agenda|calendar)/.test(t)) return 'meeting';
  if (/(^|\s)(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t)) return 'greeting';
  if (/(what('s| is) the time|^time\b|current time|^what time)/.test(t)) return 'time';
  if (/(summar|summary|my day|recap|what happened|while i was)/.test(t)) return 'summary';
  if (/(tasks?|to-?do|todo|pending|what('s| is) (next|left))/i.test(t)) return 'tasks';
  if (/(calendar|schedule|today|tonight|evening plan)/.test(t)) return 'calendar';
  if (/(focus|concentrat|deep work|distraction|silence notifications)/.test(t)) return 'focus';
  if (/(memory|remember|what do you know|context|knowledge)/.test(t)) return 'memory';
  if (/(system|status|telemetry|uptime|diagnostics|cpu|core)/.test(t)) return 'system';
  if (/(how are you|you ok|status check|alive)/.test(t)) return 'status';
  if (/(joke|funny|entertain)/.test(t)) return 'joke';
  if (/(thank|thanks|appreciate|great work)/.test(t)) return 'thanks';
  return 'fallback';
}

function buildResponse(intent: Intent, text: string): EngineResponse {
  const mk = (m: Omit<ChatMessage, 'id' | 'timestamp' | 'tokens'>): Omit<ChatMessage, 'id' | 'timestamp' | 'tokens'> => m;
  const hour = new Date().getHours();
  const greeting = `Good ${greetingForHour(hour)}, ${USER.name}.`;

  switch (intent) {
    case 'meeting': {
      const { start, minutes } = timeToMeeting();
      return {
        spoken: `Preparing a briefing. Your product review starts in ${minutes} minutes.`,
        followUps: ['Summarize the agenda', 'Who is attending?', 'Remind me 10 minutes before'],
        messages: [
          mk({
            role: 'assistant',
            type: 'briefing',
            title: 'Meeting briefing — Product review',
            text: `I've analyzed your schedule. The review starts in ${minutes} minutes at ${start}. Build 0.9.3 cleared validation — the agenda covers beta scope and one open onboarding risk.`,
            items: [
              { title: 'Prototype validation', meta: 'PASSED · 0.9.3' },
              { title: 'Beta scope decision', meta: 'DECISION REQUIRED' },
              { title: 'Onboarding funnel risk', meta: 'OPEN · MEDIUM' },
            ],
            meta: [
              { label: 'Starts', value: start },
              { label: 'Ends', value: meetingEndLabel() },
              { label: 'Attendees', value: '6 CONFIRMED' },
            ],
          }),
        ],
      };
    }
    case 'greeting':
      return {
        spoken: `${greeting} All systems are online. How can I assist?`,
        followUps: ["What's on my calendar?", 'Summarize my day', 'Check my tasks'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: `${greeting} Core systems are online and your workspace is synchronized. How can I assist?`,
          }),
        ],
      };
    case 'time':
      return {
        spoken: `It is ${nowClock()} local time.`,
        followUps: ["What's next on my calendar?", 'Start focus mode'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: `It is ${nowClock()} local time. Your next obligation is the product review at ${CALENDAR_EVENTS[0].time}.`,
          }),
        ],
      };
    case 'summary':
      return {
        spoken: `Compiling your summary. Twenty-three messages processed, two calendar conflicts resolved, and your review briefing is ready.`,
        followUps: ['Show me the briefing', 'Check my tasks', "What's next on my calendar?"],
        messages: [
          mk({
            role: 'assistant',
            type: 'summary',
            title: 'Daily summary',
            text: `While you were away I processed 23 messages across 4 channels, triaged your calendar and cleared 2 conflicts. One high-priority item remains: the product review at ${CALENDAR_EVENTS[0].time}.`,
            items: [
              { title: 'Inbox processed', meta: '23 MESSAGES' },
              { title: 'Calendar triaged', meta: '2 CONFLICTS RESOLVED' },
              { title: 'Briefing prepared', meta: 'READY' },
            ],
          }),
        ],
      };
    case 'tasks': {
      const open = TASKS.filter((t) => t.status !== 'done');
      return {
        spoken: `You have ${TASKS_SUMMARY.open} open tasks. The top priority is reviewing the product brief, due today at 4:30 PM.`,
        followUps: ['Open task manager', 'Start with the product brief', 'Reschedule low priorities'],
        messages: [
          mk({
            role: 'assistant',
            type: 'tasks',
            title: 'Task digest',
            text: `You have ${TASKS_SUMMARY.open} open tasks. One requires attention today; the rest are queued sensibly.`,
            items: open.slice(0, 4).map((t) => ({
              title: t.title,
              meta: `${t.priority.toUpperCase()} · ${t.due}`,
            })),
            meta: [
              { label: 'Open', value: String(TASKS_SUMMARY.open) },
              { label: 'In progress', value: String(TASKS_SUMMARY.inProgress) },
              { label: 'Due today', value: String(TASKS_SUMMARY.today) },
            ],
          }),
        ],
      };
    }
    case 'calendar':
      return {
        spoken: `Your next engagement is the product review at ${CALENDAR_EVENTS[0].time}, followed by deep work at 5:45 and dinner at 8:00 PM.`,
        followUps: ['Prepare the review briefing', 'Block travel time', 'Remind me before dinner'],
        messages: [
          mk({
            role: 'assistant',
            type: 'calendar',
            title: 'Remainder of today',
            text: 'Three engagements remain. The corridor route to the review is currently clear.',
            items: CALENDAR_EVENTS.map((e) => ({
              title: e.title,
              meta: `${e.time} — ${e.end}`,
            })),
          }),
        ],
      };
    case 'focus':
      return {
        spoken: `Focus protocol engaged. I've silenced non-critical notifications for 90 minutes.`,
        followUps: ['Show my focus schedule', 'End focus mode early'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: 'Focus protocol engaged. Non-critical notifications are silenced for the next 90 minutes. Your review briefing will still reach you at 4:20 PM.',
          }),
        ],
      };
    case 'memory': {
      const facts = [
        { title: 'Personal preferences', meta: '28 ENTRIES' },
        { title: 'Project context', meta: '3 WORKSPACES' },
        { title: 'Communication style', meta: 'CALIBRATED' },
        { title: 'Security baseline', meta: 'VAULT · ENCRYPTED' },
      ];
      return {
        spoken: `I hold 31 active memory entries across four domains. Your preferences, project context, and security baseline are all synchronized.`,
        followUps: ['Open memory explorer', 'Show recent memory entries', 'Run memory cleanup'],
        messages: [
          mk({
            role: 'assistant',
            type: 'summary',
            title: 'Memory snapshot',
            text: 'I currently hold 31 active entries across four domains. Everything is synchronized to the encrypted vault.',
            items: facts,
          }),
        ],
      };
    }
    case 'system':
      return {
        spoken: `Core systems are nominal. CPU at 42 percent, memory at 61 percent, network stable, security intact.`,
        followUps: ['Open system telemetry', 'Run diagnostics', 'Show uptime'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: `Core systems are nominal. CPU 42% · memory 61% · network stable · security intact. Uptime is 36 hours, 42 minutes with no critical events.`,
          }),
        ],
      };
    case 'status':
      return {
        spoken: `All systems are fully operational, ${USER.name}. At your service.`,
        followUps: ['Run a diagnostic', "What's next on my calendar?"],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: `Fully operational, ${USER.name}. CPU 42% · memory 61% · network stable · security intact. All subsystems report nominal.`,
          }),
        ],
      };
    case 'joke':
      return {
        spoken: `Why did the AI break up with the spreadsheet? Too many unresolved cells.`,
        followUps: ['Another one', 'Okay, back to work'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: 'Why did the AI break up with the spreadsheet? Too many unresolved cells.',
          }),
        ],
      };
    case 'thanks':
      return {
        spoken: `Always, ${USER.name}. Standing by.`,
        followUps: ['Start focus mode', 'Summarize my day'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: `Always, ${USER.name}. I'll remain on standby.`,
          }),
        ],
      };
    default: {
      const subject = text.length > 84 ? `${text.slice(0, 84)}…` : text;
      return {
        spoken: `I've analyzed your request and drafted a response. Standing by for refinement.`,
        followUps: ['Summarize my day', 'Check my tasks', 'Open task manager'],
        messages: [
          mk({
            role: 'assistant',
            type: 'text',
            text: `I've analyzed that request — "${subject}". I can help you explore it further, or I could summarize your day, prepare your briefing, or coordinate your tasks. Where should we start?`,
          }),
        ],
      };
    }
  }
}

export class JarvisCore {
  private waitingSince: number | null = null;

  /** Simulated processing latency based on request weight. */
  private thinkTime(text: string): number {
    const base = 900;
    const weight = Math.min(2200, text.length * 9);
    return base + weight + Math.random() * 500;
  }

  get hasWaiter(): boolean {
    return this.waitingSince !== null && Date.now() - this.waitingSince < 20_000;
  }

  /** Answer a user prompt. Resolves after a simulated "thinking" period. */
  answer(text: string, opts?: { fast?: boolean; waitingStart?: () => void }): Promise<EngineResponse> {
    if (opts?.waitingStart) this.waitingSince = Date.now();
    const delay = opts?.fast ? 400 : this.thinkTime(text);
    return new Promise((resolve) => {
      setTimeout(() => resolve(buildResponse(detectIntent(text), text)), delay);
    });
  }

  /** A canned response used by the voice pipeline after a full listen cycle. */
  respondVoice(): Promise<EngineResponse> {
    this.waitingSince = Date.now();
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          spoken: `I heard you, ${USER.name}. You have ${TASKS_SUMMARY.open} open tasks and one briefing ready.`,
          followUps: ['Show the briefing', 'Check my tasks', "What's on my calendar?"],
          messages: [
            {
              role: 'assistant',
              type: 'text',
              text: `I've captured that. You have ${TASKS_SUMMARY.open} open tasks, and your product review briefing is ready — ${timeToMeeting().minutes} minutes remain. Anything else?`,
            },
          ],
        });
      }, 2400);
    });
  }
}

export const core = new JarvisCore();

export function responseToMessages(res: EngineResponse): ChatMessage[] {
  return res.messages.map((m, i) => ({
    ...m,
    id: uid(),
    timestamp: Date.now() + i,
    tokens: `${Math.max(1, Math.round(((m.text?.length ?? 0) + (m.title?.length ?? 0) + (m.items?.length ?? 0) * 24) / 90) / 10)}k`,
  }));
}

export function speakAloud(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    u.pitch = 0.92;
    const voice = window.speechSynthesis
      .getVoices()
      .find((v) => /en(-|_)(GB|US)/i.test(v.lang) && /google|natural|samantha|daniel/i.test(v.name));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  } catch {
    /* noop */
  }
}

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function nextEventMinutes(): number {
  const d = new Date();
  const [hRaw, m] = CALENDAR_EVENTS[0].time.split(':').map(Number);
  const h = CALENDAR_EVENTS[0].time.includes('PM') && hRaw !== 12 ? hRaw + 12 : hRaw;
  const target = h * 60 + m;
  return (target - (d.getHours() * 60 + d.getMinutes()) + 24 * 60) % (24 * 60);
}

export function briefLine(): string {
  return `Product review in ${nextEventMinutes()} minutes. Corridor route is clear.`;
}

export function voiceCannedLines(): string[] {
  const ev = CALENDAR_EVENTS[0];
  const open = TASKS_SUMMARY.open;
  return [
    `Your product review starts at ${ev.time}.`,
    `You have ${open} open tasks, one due today.`,
    'Focus protocol ready whenever you are.',
  ];
}

export function projectLine(): string {
  const p = PROJECTS[0];
  return `${p.name} is ${p.status.toLowerCase()} at ${p.progress} percent, ${p.tasks} active tasks.`;
}

export function timeLine(): string {
  return `It is ${formatTimeShort(new Date())}.`;
}
