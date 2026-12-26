import { at, shift } from '../lib/dates';
import type { VitalId, WatchReading } from '../lib/types';

export type WatchData = Partial<Record<VitalId, WatchReading>>;
export type Sample = { value: number; fromWatch: boolean; time: Date };

/** Watch samples if there are any, otherwise what other devices wrote. */
export const preferWatch = <T extends { fromWatch: boolean }>(list: T[]): T[] => {
  const watch = list.filter((x) => x.fromWatch);
  return watch.length ? watch : list;
};
const round = (n: number, decimals: number) => Math.round(n * 10 ** decimals) / 10 ** decimals;

export function percentile(list: Sample[], p: number, decimals = 0): WatchReading | undefined {
  const s = preferWatch(list).sort((a, b) => a.value - b.value);
  if (!s.length) return undefined;
  const x = s[Math.floor((s.length - 1) * p)];
  return { value: round(x.value, decimals), fromWatch: x.fromWatch };
}
export function latest(list: Sample[], decimals = 0): WatchReading | undefined {
  const s = preferWatch(list).sort((a, b) => +b.time - +a.time)[0];
  return s && { value: round(s.value, decimals), fromWatch: s.fromWatch };
}
/** The whole calendar day, and the night that ended on it (18:00 the day before to 14:00). */
export const windows = (key: string) => ({
  start: at(key, 0), end: at(shift(key, 1), 0),
  nightStart: at(shift(key, -1), 18), nightEnd: at(key, 14),
});
/** Drops vitals we found nothing for, so their fields stay blank. */
export function compact(data: Record<string, WatchReading | undefined>): WatchData {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v)) as WatchData;
}
/** One failing measurement must not lose the others. */
export async function orEmpty<T>(work: Promise<readonly T[]>): Promise<readonly T[]> {
  try { return await work; } catch { return []; }
}
