import { drinkTotals, volume } from './drinks';
import { hourLabel } from './dates';
import { wholeDay } from './records';
import { measureOf } from './report';
import { ABDOMEN_REGIONS, ABDOMEN_STATES, FIELDS, PAIN_AREAS, SECTIONS, STOOL_COLORS, STOOL_TYPES, URINE_COLORS, VITALS, labelOf } from './schema';
import { CHOICE_RULES, STOOL_COLOR, STOOL_TYPE, URINE, scaleIsOut } from './signs';
import type { StoolGap } from './stool';
import type { Day, SectionId, Settings } from './types';

/** `out` marks a value outside the usual. */
export type Item = { text: string; out: boolean };

/** Everything recorded on a day, section by section, in the order of the log. */
export function recorded(raw: Day, settings: Settings, gap?: StoolGap): { id: SectionId; title: string; items: Item[] }[] {
  const day = wholeDay(raw);
  const items = (id: SectionId): Item[] => {
    const list: Item[] = [], add = (text: string, out = false) => { list.push({ text, out }); };
    if (id === 'food') {
      for (const [h, f] of Object.entries(day.food)) add(`${hourLabel(Number(h), f.minute)} ${f.text.trim()}`);
      const { water, other } = drinkTotals(day);
      if (water) add(`Water ${volume(water)}`);
      if (other) add(`Other drinks ${volume(other)}`);
    }
    for (const f of FIELDS[id] ?? []) {
      if (f.kind === 'scale' && day.scales[f.id] !== undefined) add(`${f.label} ${day.scales[f.id]}/10`, scaleIsOut(f.id, day.scales[f.id]));
      const picked = day.choices[f.id];
      if (f.kind === 'choice' && picked) add(`${f.label}: ${labelOf(f.options, picked)!.toLowerCase()}`, !!CHOICE_RULES[f.id]?.[picked]);
      if (f.kind === 'cravings' && day.cravings.length) add(`Cravings: ${day.cravings.join(' and ')}`);
    }
    if (id === 'vitals') for (const v of VITALS) {
      const m = measureOf(day, v.id, settings);
      if (m) add(`${v.label} ${m.value.toFixed(v.decimals)} ${v.unit}`, m.state === 'low' || m.state === 'high');
    }
    if (id === 'physical') {
      for (const [r, st] of Object.entries(day.abdomen)) add(`Abdomen, ${labelOf(ABDOMEN_REGIONS, r)!.toLowerCase()}: ${labelOf(ABDOMEN_STATES, st)!.toLowerCase()}`, st !== 'soft');
      for (const [a, n] of Object.entries(day.pain)) add(`${labelOf(PAIN_AREAS, a)} pain ${n}/10`, n >= 4);
    }
    if (id === 'elimination') {
      if (gap) add(`${gap.level === 3 ? 'Constipation: ' : ''}${gap.hours} h ${gap.ongoing ? 'since the last stool' : 'between stools'}`, gap.level > 0);
      const say = (what: string, time: string, words: (string | undefined)[]) =>
        `${time} ${[what, ...words.filter(Boolean).map((w) => w!.toLowerCase())].join(', ')}`;
      for (const e of [...day.stool].sort((a, b) => a.time.localeCompare(b.time)))
        add(say('Stool', e.time, [e.type ? STOOL_TYPES[e.type] : undefined, labelOf(STOOL_COLORS, e.color)]), !!(STOOL_TYPE[e.type ?? 0] || STOOL_COLOR[e.color ?? '']));
      for (const e of [...day.urine].sort((a, b) => a.time.localeCompare(b.time)))
        add(say('Urine', e.time, [labelOf(URINE_COLORS, e.color)]), !!e.color && e.color !== 'clear' && !!URINE[e.color]);
    }
    return list;
  };
  return SECTIONS.map((s) => ({ id: s.id, title: s.title, items: items(s.id) })).filter((s) => s.items.length);
}
