import { describe, expect, it } from 'vitest';
import { moveClock, shift, isDayKey } from './dates';
import { PATTERNS } from './patterns';
import { buildReport } from './report';
import { FIELDS, hasEntries } from './schema';
import { CHOICE_RULES } from './signs';
import { emptyDay, type Day, type Settings } from './types';
import { unionHours } from '../watch/sleep';
import { nextMessageDate } from '../reminder/when';

const settings: Settings = { heightCm: 180, watchConnected: false, messageOn: true };
const day = (d: Partial<Day>): Day => ({ ...emptyDay(), ...d });
const organs = (d: Partial<Day>) => buildReport(day(d), settings).organs.map((o) => o.id);
const flags = (d: Partial<Day>) => buildReport(day(d), settings).flags.map((f) => f.title);

describe('report', () => {
  it('an empty day is empty: no signs, flags or red organs', () => {
    const r = buildReport(emptyDay(), settings);
    expect(r.empty).toBe(true);
    expect([r.signs, r.flags, r.organs, r.measures]).toEqual([[], [], [], []]);
  });
  it('a healthy day has nothing in red', () => {
    const r = buildReport(day({
      choices: { lips: 'moist', skin: 'normal', tongueColor: 'pink', tongueCoating: 'thin', throatMucus: 'none', stuffyNose: 'no' },
      scales: { brainFog: 1, stress: 2, happiness: 9, energyAfterEating: 8, generalEnergy: 8 },
      stool: [{ id: 'a', time: '07:00', type: 4, color: 'brown' }], urine: [{ id: 'b', time: '07:00', color: 'pale' }],
      manual: { heartRate: 60, systolic: 119, diastolic: 79, breathing: 20, temperature: 37.2, oxygen: 95, glucose: 99, waist: 89, sleep: 7 },
    }), settings);
    expect(r.signs).toEqual([]); expect(r.flags).toEqual([]); expect(r.organs).toEqual([]);
    expect(r.measures.filter((m) => m.state === 'low' || m.state === 'high')).toEqual([]);
  });
  it('one weak sign never colors an organ, two do', () => {
    expect(organs({ choices: { darkCircles: 'yes' } })).toEqual([]);
    expect(organs({ choices: { darkCircles: 'yes', eyeShape: 'puffy' } })).toEqual(['kidneys']);
  });
  it('repeated entries of the same color count once', () => {
    expect(organs({ urine: [1, 2, 3].map((n) => ({ id: `${n}`, time: '08:00', color: 'dark' })) })).toEqual([]);
  });
  it('applies the range edges', () => {
    expect(organs({ manual: { systolic: 129, diastolic: 79 } })).toEqual([]);
    expect(organs({ manual: { systolic: 130, diastolic: 79 } })).toEqual(['heart']);
    expect(organs({ manual: { glucose: 100 } })).toEqual(['pancreas']);
    expect(organs({ manual: { waist: 90 } })).toEqual([]);
    expect(buildReport(day({ manual: { waist: 90 } }), settings).measures[0].state).toBe('high');
    expect(buildReport(day({ manual: { waist: 90 } }), { ...settings, heightCm: undefined }).measures[0].state).toBe('none');
  });
  it('raises medical flags', () => {
    expect(flags({ manual: { systolic: 180, diastolic: 120 } })).toEqual(['High blood pressure']);
    expect(flags({ manual: { systolic: 181 } })).toEqual(['Very high blood pressure']);
    expect(flags({ manual: { oxygen: 89 } })).toEqual(['Low oxygen']);
    expect(flags({ pain: { chest: 1 } })).toEqual(['Chest pain']);
    expect(flags({ stool: [{ id: 'a', time: '07:00', color: 'black' }] })).toEqual(['Black stool']);
    expect(flags({ choices: { eyeWhites: 'yellowish' }, scales: { happiness: 2 } })).toEqual(['Yellow eyes or skin', 'A hard day']);
  });
  it('typed values win over the watch', () => {
    const r = buildReport(day({ manual: { heartRate: 70 }, watch: { heartRate: { value: 130, fromWatch: true } } }), settings);
    expect(r.measures[0].value).toBe(70); expect(r.flags).toEqual([]);
  });
  it('names the leading pattern of each tradition', () => {
    const r = buildReport(day({ choices: { throatMucus: 'lot', stuffyNose: 'yes', tongueCoating: 'thick', lips: 'dry' } }), settings);
    expect(r.traditions.map((t) => t.patterns.map((p) => p.name))).toEqual([
      ['Raised Kapha'], ['Dampness or phlegm'], ['Excess Balgham (phlegm)'], ['Fluid imbalance (suitai)'],
    ]);
  });
  it('every rule points to a real option and a real pattern', () => {
    const choices = Object.values(FIELDS).flat().filter((f) => f.kind === 'choice');
    const keys = ['ayurveda', 'chinese', 'unani', 'japanese'] as const;
    for (const [field, rules] of Object.entries(CHOICE_RULES)) {
      const f = choices.find((c) => c.id === field)!;
      for (const [option, row] of Object.entries(rules)) {
        expect(f.options.map((x) => x.id), field).toContain(option);
        row.slice(2).forEach((p, i) => p && expect(PATTERNS[keys[i]], `${field}.${option}`).toHaveProperty(p as string));
      }
    }
  });
  it('watch data alone counts as an entry', () => {
    expect(hasEntries(day({ watch: { sleep: { value: 7, fromWatch: true } } }))).toBe(true);
  });
});

describe('dates and times', () => {
  it('moves days and clocks across edges', () => {
    expect(shift('2026-12-31', 1)).toBe('2027-01-01');
    expect(moveClock('23:55', 10)).toBe('00:05'); expect(moveClock('00:00', -60)).toBe('23:00');
    expect(isDayKey('2026-02-30')).toBe(false);
  });
  it('merges overlapping sleep from two sources', () => {
    const t = (h: number) => new Date(2026, 0, 1, h);
    expect(unionHours([[t(0), t(4)], [t(3), t(6)], [t(7), t(8)]])).toBe(7);
  });
  it('sends the message at 21:00 today, once, and only when there is something to report', () => {
    const now = new Date(2026, 11, 26, 14);
    expect(nextMessageDate(true, now)).toEqual(new Date(2026, 11, 26, 21));
    expect(nextMessageDate(false, now)).toBeUndefined();
    expect(nextMessageDate(true, new Date(2026, 11, 26, 21))).toBeUndefined();
  });
});
