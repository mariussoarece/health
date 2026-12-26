const two = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const isDayKey = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dayKey(fromKey(s)) === s;
export const shift = (key: string, days: number) => {
  const d = fromKey(key);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
};
export const at = (key: string, hour: number) => {
  const d = fromKey(key);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour);
};
export const clock = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
export const hourLabel = (h: number, m = 0) => `${two(h)}:${two(m)}`;
/** Moves "HH:MM" by minutes, wrapping round midnight. */
export const moveClock = (time: string, minutes: number) => {
  const [h, m] = time.split(':').map(Number);
  const t = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return hourLabel(Math.floor(t / 60), t % 60);
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = (key: string) => {
  const d = fromKey(key);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
export const shortDate = (key: string) => {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};
export const relativeDay = (key: string, today: string) =>
  key === today ? 'Today' : key === shift(today, -1) ? 'Yesterday' : longDate(key);
