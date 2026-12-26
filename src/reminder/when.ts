import { at, dayKey, shift } from '../lib/dates';

export const MESSAGE_HOUR = 21;
/** iPhones keep at most 64 planned messages per app, so this stays below that. */
export const DAYS_AHEAD = 60;

export type MessageKind = 'report' | 'fill';
export type Message = { dayKey: string; date: Date; kind: MessageKind };

/**
 * One message every evening. Tonight's is the report if today has entries. Later
 * days are still empty, so they start as reminders and change once something is logged.
 */
export function planEvenings(todayHasEntries: boolean, now: Date): Message[] {
  const today = dayKey(now);
  return Array.from({ length: DAYS_AHEAD }, (_, i): Message => {
    const key = shift(today, i);
    return { dayKey: key, date: at(key, MESSAGE_HOUR), kind: i === 0 && todayHasEntries ? 'report' : 'fill' };
  }).filter((m) => m.date > now);
}
