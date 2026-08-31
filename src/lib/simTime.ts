/**
 * Simulated timeline anchored to the real clock, so every surface
 * (briefing, calendar, countdown, voice lines) stays consistent.
 */

const BOOT_MS = Date.now();

export const MEETING_START_MS = BOOT_MS + 34 * 60_000; // product review
export const MEETING_END_MS = MEETING_START_MS + 45 * 60_000;
export const FOCUS_START_MS = MEETING_END_MS + 30 * 60_000;
export const FOCUS_END_MS = FOCUS_START_MS + 90 * 60_000;
export const DINNER_START_MS = FOCUS_END_MS + 45 * 60_000;
export const DINNER_END_MS = DINNER_START_MS + 90 * 60_000;

function clockLabel(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
}

export const meetingStartLabel = (): string => clockLabel(MEETING_START_MS);
export const meetingEndLabel = (): string => clockLabel(MEETING_END_MS);
export const focusStartLabel = (): string => clockLabel(FOCUS_START_MS);
export const focusEndLabel = (): string => clockLabel(FOCUS_END_MS);
export const dinnerStartLabel = (): string => clockLabel(DINNER_START_MS);
export const dinnerEndLabel = (): string => clockLabel(DINNER_END_MS);

export function minutesToMeeting(): number {
  return Math.max(0, Math.round((MEETING_START_MS - Date.now()) / 60_000));
}
