import { shift } from './dates';
import { drinkTotals } from './drinks';
import { asDay } from './records';
import { FIELDS, URINE_COLORS, VITALS, labelOf } from './schema';
import { CHOICE_RULES, scaleIsOut } from './signs';
import { gapText, stoolGap } from './stool';
import type { Day, Settings, VitalId } from './types';

export const DAYS = 7;
/** Hours at the top of the stool graph. */
export const STOOL_TOP = 96;

/** `score` is the height in the graph, from 0 (low) to 1 (high); `text` is the real value, `out` is outside the usual. */
export type Point = { score: number; text: string; out: boolean } | undefined;
export type Trend = { id: string; label: string; unit?: string; highIsGood?: boolean; points: Point[] };

/** Which parameters share a graph, and in what order. */
export const ENERGY = ['brainFog', 'energyAfterEating', 'generalEnergy', 'throatMucus'];
export const MOOD = ['stress', 'happiness', 'darkCircles', 'stuffyNose'];
export const pickTrends = (all: Trend[], ids: string[]) => ids.map((id) => all.find((t) => t.id === id)).filter((t) => t !== undefined);

const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const short = (x: number) => String(Number(x.toFixed(1)));

/** High is good for these. For every other parameter, low is. */
const HIGH_IS_GOOD = ['happiness', 'energyAfterEating', 'generalEnergy'];

const CHOICE_SCORES: Record<string, Record<string, number>> = {
  throatMucus: { none: 0, little: 0.5, lot: 1 },
  stuffyNose: { no: 0, little: 0.5, yes: 1 },
  darkCircles: { no: 0, yes: 1 },
};
/** Only the four usual shades sit on a scale. Other colors belong in the warnings, not in a line. */
export const URINE_SCORES: Record<string, number> = { clear: 0, pale: 0.33, yellow: 0.66, dark: 0.99 };

/** Inside the typical range the score is 0. It climbs to 1 at `bad`, well outside it. */
const BAD: Partial<Record<VitalId, { low?: number; high?: number }>> = {
  heartRate: { low: 40, high: 130 }, systolic: { high: 180 }, diastolic: { high: 120 }, breathing: { low: 8, high: 30 },
  temperature: { low: 35, high: 39.4 }, oxygen: { low: 88 }, glucose: { low: 54, high: 200 }, sleep: { low: 4, high: 12 },
};
export function vitalScore(id: VitalId, value: number, settings: Settings): number | undefined {
  const v = VITALS.find((x) => x.id === id)!;
  let { low, high } = v, bad = BAD[id];
  if (id === 'waist') {
    if (!settings.heightCm) return undefined; // Nothing to judge it by yet.
    high = settings.heightCm * 0.5; bad = { high: settings.heightCm * 0.6 };
  }
  if (low !== undefined && bad?.low !== undefined && value < low) return clamp((low - value) / (low - bad.low));
  if (high !== undefined && bad?.high !== undefined && value > high) return clamp((value - high) / (bad.high - high));
  return 0;
}

/** Each parameter over the 7 days ending on `last`. With several records in a day, the day's average counts. */
export function trends(getDay: (key: string) => Day, last: string, settings: Settings, now = new Date()): Trend[] {
  const days = Array.from({ length: DAYS }, (_, i) => getDay(shift(last, i - DAYS + 1)));
  /** Every saved record of a day, then whatever is still unsaved. */
  const parts = days.map((d) => [...d.records.map(asDay), d]);
  const line = (id: string, label: string, point: (i: number) => Point, unit?: string): Trend =>
    ({ id, label, unit, highIsGood: HIGH_IS_GOOD.includes(id), points: days.map((_, i) => point(i)) });
  const numbers = (list: (number | undefined)[]) => list.filter((n) => n !== undefined);

  const all: Trend[] = [];
  for (const f of FIELDS.mental!)
    if (f.kind === 'scale') all.push(line(f.id, f.label, (i) => {
      const n = numbers(parts[i].map((p) => p.scales[f.id]));
      return n.length ? { score: (mean(n) - 1) / 9, text: short(mean(n)), out: scaleIsOut(f.id, mean(n)) } : undefined;
    }, '/10'));
  for (const f of FIELDS.internals!)
    if (f.kind === 'choice' && CHOICE_SCORES[f.id]) all.push(line(f.id, f.id === 'throatMucus' ? 'Morning mucus' : f.label, (i) => {
      const picked = parts[i].map((p) => p.choices[f.id]).filter(Boolean);
      return picked.length ? { score: mean(picked.map((c) => CHOICE_SCORES[f.id][c])), text: [...new Set(picked)].map((c) => labelOf(f.options, c)).join(', '), out: picked.some((c) => !!CHOICE_RULES[f.id]?.[c]) } : undefined;
    }));
  for (const v of VITALS) all.push(line(v.id, v.label, (i) => {
    const typed = numbers(parts[i].map((p) => p.manual[v.id]));
    const value = typed.length ? mean(typed) : days[i].watch[v.id]?.value;
    const score = value === undefined ? undefined : vitalScore(v.id, value, settings);
    return score === undefined ? undefined : { score, text: short(value!), out: score > 0 };
  }));
  all.push(line('urine', 'Urine color', (i) => {
    const colors = days[i].urine.map((u) => u.color).filter((c): c is string => !!c && c in URINE_SCORES);
    return colors.length ? { score: mean(colors.map((c) => URINE_SCORES[c])), text: [...new Set(colors)].map((c) => labelOf(URINE_COLORS, c)).join(', '), out: colors.includes('dark') } : undefined;
  }));
  // Hours between stools. Anything beyond the top of the graph is drawn at the top.
  all.push(line('stool', 'Time between stools', (i) => {
    const gap = stoolGap(getDay, shift(last, i - DAYS + 1), now);
    return gap && { score: Math.min(1, gap.hours / STOOL_TOP), text: gapText(gap), out: gap.level > 0 };
  }));
  return all.filter((t) => t.points.some(Boolean));
}

/** Both drink totals per day. A day without any drink logged is a gap, not a zero. */
export const drinkTrend = (getDay: (key: string) => Day, last: string) =>
  Array.from({ length: DAYS }, (_, i) => {
    const key = shift(last, i - DAYS + 1), day = getDay(key);
    return { key, totals: day.drinks.length ? drinkTotals(day) : undefined };
  });
