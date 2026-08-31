import { meetingEndLabel, meetingStartLabel } from '../lib/simTime';

export type ChatRole = 'user' | 'assistant';
export type ChatMessageType = 'text' | 'briefing' | 'tasks' | 'calendar' | 'summary';

export interface ChatMetaItem {
  label: string;
  value: string;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  type: ChatMessageType;
  text?: string;
  title?: string;
  items?: Array<{ title: string; meta: string }>;
  meta?: ChatMetaItem[];
  timestamp: number;
  tokens: string;
  audioId?: string;
}

export const INITIAL_TRANSCRIPT: ChatMessage[] = [
  {
    id: 'm-1',
    role: 'assistant',
    type: 'text',
    text: `Good evening, Shiv. Core systems are nominal. You have one high-priority obligation remaining — a product review at ${meetingStartLabel()}. I've prepared a briefing.`,
    timestamp: Date.now() - 46 * 60_000,
    tokens: '0.3k',
  },
  {
    id: 'm-2',
    role: 'user',
    type: 'text',
    text: 'How much time do I have?',
    timestamp: Date.now() - 45 * 60_000,
    tokens: '0.1k',
  },
  {
    id: 'm-3',
    role: 'assistant',
    type: 'text',
    text: 'About half an hour. Traffic on the corridor route is clear — you can depart 18 minutes from now and still arrive comfortably early.',
    timestamp: Date.now() - 44 * 60_000,
    tokens: '0.4k',
  },
  {
    id: 'm-4',
    role: 'user',
    type: 'text',
    text: 'Walk me through the review.',
    timestamp: Date.now() - 43 * 60_000,
    tokens: '0.1k',
  },
  {
    id: 'm-5',
    role: 'assistant',
    type: 'briefing',
    title: 'Meeting briefing — Product review',
    text: 'Prototype build 0.9.3 cleared validation. Decision agenda: scope of the public beta and one open risk regarding onboarding drop-off.',
    items: [
      { title: 'Prototype validation', meta: 'PASSED · 0.9.3' },
      { title: 'Beta scope decision', meta: 'DECISION REQUIRED' },
      { title: 'Onboarding funnel risk', meta: 'OPEN · MEDIUM' },
    ],
    meta: [
      { label: 'Starts', value: meetingStartLabel() },
      { label: 'Ends', value: meetingEndLabel() },
      { label: 'Attendees', value: '6 CONFIRMED' },
    ],
    timestamp: Date.now() - 42 * 60_000,
    tokens: '1.1k',
  },
  {
    id: 'm-6',
    role: 'user',
    type: 'text',
    text: 'What happened while I was away?',
    timestamp: Date.now() - 40 * 60_000,
    tokens: '0.1k',
  },
  {
    id: 'm-7',
    role: 'assistant',
    type: 'summary',
    title: 'While you were away',
    text: 'I monitored four channels, processed 23 messages and cleared the two items that required your attention. Everything else is queued.',
    items: [
      { title: 'Inbox processed', meta: '23 MESSAGES' },
      { title: 'Pull request reviewed', meta: 'JARVIS-UI · MERGED' },
      { title: 'Calendar triaged', meta: '2 CONFLICTS RESOLVED' },
    ],
    timestamp: Date.now() - 39 * 60_000,
    tokens: '0.9k',
  },
];
