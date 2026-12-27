import { dayKey, fromKey, shift } from './dates';
import { wholeDay } from './records';
import { hasEntries } from './schema';
import type { Day } from './types';

/** `ongoing`: no stool that day, so the hours run from the last one to the end of the day, or to now. */
export type StoolGap = { hours: number; ongoing: boolean; level: 0 | 1 | 2 | 3 };

/** Above these hours a gap is long, very long, and constipation. */
export const LIMITS = [30, 54, 74] as const;
export const levelOf = (hours: number) => LIMITS.filter((l) => hours > l).length as StoolGap['level'];
export const gapText = (g: StoolGap) => `${g.hours} h${['', ', long', ', very long', ', constipation'][g.level]}`;

const LOOK_BACK = 14;
const moment = (key: string, time: string) => {
  const d = fromKey(key), [h, m] = time.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
};
/** Watch data arrives by itself, so it does not show that the person was logging. */
const logged = (d: Day) => hasEntries({ ...wholeDay(d), watch: {} });

/** The longest wait that ended on this day, or the one still going on. Nothing if it cannot be known. */
export function stoolGap(getDay: (key: string) => Day, key: string, now = new Date()): StoolGap | undefined {
  const day = getDay(key), today = dayKey(now);
  if (!logged(day) || key > today) return undefined;
  const times = day.stool.map((s) => moment(key, s.time)).sort((a, b) => a - b);

  let before: number | undefined;
  for (let i = 1; i <= LOOK_BACK; i++) {
    const k = shift(key, -i), d = getDay(k);
    // A day with nothing logged may hide a stool, so the wait before it is unknown.
    if (!logged(d)) break;
    if (d.stool.length) { before = Math.max(...d.stool.map((s) => moment(k, s.time))); break; }
  }
  const ongoing = times.length === 0;
  const marks = [...(before === undefined ? [] : [before]), ...(ongoing ? [key === today ? now.getTime() : fromKey(shift(key, 1)).getTime()] : times)];
  if (marks.length < 2) return undefined;
  const hours = Math.round(Math.max(...marks.slice(1).map((t, i) => t - marks[i])) / 3_600_000);
  return { hours, ongoing, level: levelOf(hours) };
}
