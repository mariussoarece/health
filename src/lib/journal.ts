import type { Day } from './types';

export type JournalEntry = { key: string; major?: string; grateful?: string };

/** Every day with something written, newest first. */
export function journal(days: Iterable<[string, Day]>): JournalEntry[] {
  return [...days]
    .map(([key, d]) => ({ key, major: d.notes.majorThings?.trim() || undefined, grateful: d.notes.gracefulThought?.trim() || undefined }))
    .filter((e) => e.major || e.grateful)
    .sort((a, b) => b.key.localeCompare(a.key));
}
