import {
  dinnerEndLabel,
  dinnerStartLabel,
  focusEndLabel,
  focusStartLabel,
  meetingEndLabel,
  meetingStartLabel,
} from '../lib/simTime';

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  end: string;
  kind: 'meeting' | 'focus' | 'personal';
  location?: string;
  attendees?: number;
}

export const CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'e-1',
    title: 'Product review',
    time: meetingStartLabel(),
    end: meetingEndLabel(),
    kind: 'meeting',
    location: 'Orbital room · 4F',
    attendees: 6,
  },
  {
    id: 'e-2',
    title: 'Deep work',
    time: focusStartLabel(),
    end: focusEndLabel(),
    kind: 'focus',
  },
  {
    id: 'e-3',
    title: 'Dinner · Riya',
    time: dinnerStartLabel(),
    end: dinnerEndLabel(),
    kind: 'personal',
    location: 'Nara, downtown',
  },
];

export function nextEvent(events: CalendarEvent[]): CalendarEvent | undefined {
  return events[0];
}
