import { readFlags, type Flag } from './flags';
import { PATTERNS, TRADITIONS, type Pattern } from './patterns';
import { FIELDS, VITALS, hasEntries, vitalValue, type Vital } from './schema';
import { asDay, wholeDay } from './records';
import { readSigns, type Sign } from './signs';
import type { StoolGap } from './stool';
import type { Day, OrganId, Settings, TraditionId, VitalId } from './types';

export type PatternResult = Pattern & { because: string[] };
export type TraditionResult = { id: TraditionId; name: string; idea: string; patterns: PatternResult[] };
export type Measure = {
  id: string; label: string; unit: string; value: number; decimals: number;
  min: number; max: number; low?: number; high?: number;
  state: 'in' | 'low' | 'high' | 'none';
};
export type Report = {
  empty: boolean; flags: Flag[]; signs: Sign[];
  traditions: TraditionResult[]; measures: Measure[];
  organs: { id: OrganId; because: string[] }[];
};

/** An area is highlighted at this total weight: one strong sign or two weaker ones. */
export const ORGAN_THRESHOLD = 2;

export function vitalRange(v: Vital, settings: Settings): { low?: number; high?: number } {
  if (v.id === 'waist') return settings.heightCm ? { high: settings.heightCm / 2 - 0.5 } : {};
  return { low: v.low, high: v.high };
}
export function rangeState(value: number, r: { low?: number; high?: number }): Measure['state'] {
  if (r.low === undefined && r.high === undefined) return 'none';
  if (r.low !== undefined && value < r.low) return 'low';
  if (r.high !== undefined && value > r.high) return 'high';
  return 'in';
}

/** Everything that is a number, whether or not today has it. */
export function measureOf(day: Day, id: string, settings: Settings): Measure | undefined {
  const v = VITALS.find((x) => x.id === id);
  if (v) {
    const value = vitalValue(day, v.id as VitalId);
    if (value === undefined) return undefined;
    const r = vitalRange(v, settings);
    return { id, label: v.label, unit: v.unit, decimals: v.decimals, value, min: v.min, max: v.max, ...r, state: rangeState(value, r) };
  }
  const f = FIELDS.mental!.find((x) => x.id === id && x.kind === 'scale');
  const value = day.scales[id];
  if (!f || value === undefined) return undefined;
  return { id, label: f.label, unit: '/10', decimals: 0, value, min: 1, max: 10, state: 'none' };
}
export const MEASURE_IDS = [...VITALS.map((v) => v.id), ...FIELDS.mental!.filter((f) => f.kind === 'scale').map((f) => f.id)];

/**
 * Warnings look at every record, not just the latest: a dangerous reading in the
 * morning still matters when the evening one is fine.
 */
function allFlags(raw: Day, day: Day, gap?: StoolGap): Flag[] {
  const flags = readFlags(day, gap), seen = new Set(flags.map((f) => f.title));
  for (const r of [...raw.records].sort((a, b) => b.time.localeCompare(a.time)))
    for (const f of readFlags(asDay(r)))
      if (!seen.has(f.title)) { seen.add(f.title); flags.push({ ...f, title: `${f.title} at ${r.time}` }); }
  return flags.sort((a, b) => Number(b.urgent) - Number(a.urgent));
}

export function buildReport(raw: Day, settings: Settings, gap?: StoolGap): Report {
  const day = wholeDay(raw);
  const signs = readSigns(day, settings, gap);

  const traditions = TRADITIONS.map((t) => {
    const found = new Map<string, { weight: number; because: string[] }>();
    for (const s of signs) {
      const key = s.reading[t.id];
      const cur = key ? found.get(key) : undefined;
      if (key) found.set(key, { weight: (cur?.weight ?? 0) + s.weight, because: [...(cur?.because ?? []), s.label] });
    }
    const patterns = [...found]
      .sort((a, b) => b[1].weight - a[1].weight)
      .slice(0, 2)
      // A second pattern only earns its place with at least two signs behind it.
      .filter(([, { because }], i) => i === 0 || because.length > 1)
      .map(([key, { because }]) => ({ ...PATTERNS[t.id][key], because }));
    return { ...t, patterns };
  });

  const weight = new Map<OrganId, { total: number; because: string[] }>();
  for (const s of signs) {
    // The outline shows what the traditions link, so a sign that none of them reads (blood pressure, glucose) stays out.
    if (!Object.keys(s.reading).length) continue;
    for (const [organ, w] of Object.entries(s.organs) as [OrganId, number][]) {
      const cur = weight.get(organ) ?? { total: 0, because: [] };
      weight.set(organ, { total: cur.total + w, because: [...cur.because, s.label] });
    }
  }
  const organs = [...weight]
    .filter(([, x]) => x.total >= ORGAN_THRESHOLD)
    .sort((a, b) => b[1].total - a[1].total)
    .map(([id, x]) => ({ id, because: x.because }));

  const measures = MEASURE_IDS.map((id) => measureOf(day, id, settings)).filter((m) => m !== undefined);
  return { empty: !hasEntries(day), flags: allFlags(raw, day, gap), signs, traditions, measures, organs };
}
