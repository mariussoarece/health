import { answersOf, describe, recordsOf } from './records';
import type { Day } from './types';

/** `time` is missing for answers that were never saved with the Save button. */
export type JournalEntry = { id: string; time?: string; major?: string; grateful?: string; rest?: string };
export type JournalDay = { key: string; entries: JournalEntry[] };

/** Every day with a Thoughts record, newest day first, and newest record first within a day. */
export function journal(days: Iterable<[string, Day]>): JournalDay[] {
  return [...days].map(([key, day]) => {
    const entry = (id: string, values: ReturnType<typeof answersOf>, time?: string): JournalEntry => ({
      id, time, major: values.notes?.majorThings?.trim() || undefined,
      grateful: values.notes?.gracefulThought?.trim() || undefined, rest: describe(values) || undefined,
    });
    const open = entry('open', answersOf(day, 'mental'));
    const entries = recordsOf(day, 'mental').reverse().map((r) => entry(r.id, r.values, r.time));
    // Unsaved answers only appear once there is something written.
    return { key, entries: open.major || open.grateful ? [open, ...entries] : entries };
  }).filter((d) => d.entries.length).sort((a, b) => b.key.localeCompare(a.key));
}
