import { describe, expect, it, vi } from 'vitest';
import { moveClock, shift, isDayKey } from './dates';
import { PATTERNS } from './patterns';
import { buildReport } from './report';
import { doshaOf } from './dosha';
import { journal } from './journal';
import { asDay, editRecord, saveSection, wholeDay } from './records';
import { drinkTotals, volume } from './drinks';
import { recorded } from './recorded';
import { levelOf, stoolGap } from './stool';
import { drinkTrend, trends, vitalScore } from './trend';
import { FIELDS, PAIN_AREAS, toggleCraving, hasEntries } from './schema';
import { CHOICE_RULES } from './signs';
import { emptyDay, type Day, type Settings } from './types';
import { unionHours } from '../watch/sleep';
import { DAYS_AHEAD, planEvenings } from '../reminder/when';

const box = vi.hoisted(() => Object.assign(new Map<string, string>(), { calls: 0 }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler: () => {}, SchedulableTriggerInputTypes: { DATE: 'date' },
  getPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
  cancelAllScheduledNotificationsAsync: async () => box.clear(),
  cancelScheduledNotificationAsync: async (id: string) => { box.delete(id); },
  scheduleNotificationAsync: async (n: { identifier: string; content: { data: { kind: string } } }) => {
    box.calls++; box.set(n.identifier, n.content.data.kind);
  },
}));

const settings: Settings = { heightCm: 180, watchConnected: false, messageOn: true };
const day = (d: Partial<Day>): Day => ({ ...emptyDay(), ...d });
const organs = (d: Partial<Day>) => buildReport(day(d), settings).organs.map((o) => o.id);
const flags = (d: Partial<Day>) => buildReport(day(d), settings).flags.map((f) => f.title);

describe('report', () => {
  it('an empty day is empty: no signs, flags or highlighted areas', () => {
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
  it('one weak sign never highlights an area, two do', () => {
    expect(organs({ choices: { darkCircles: 'yes' } })).toEqual([]);
    expect(organs({ choices: { darkCircles: 'yes', eyeShape: 'puffy' } })).toEqual(['kidneys']);
  });
  it('repeated entries of the same color count once', () => {
    expect(organs({ urine: [1, 2, 3].map((n) => ({ id: `${n}`, time: '08:00', color: 'dark' })) })).toEqual([]);
  });
  it('applies the range edges', () => {
    const out = (manual: Day['manual']) => buildReport(day({ manual }), settings).measures.filter((m) => m.state === 'high').map((m) => m.id);
    expect(out({ systolic: 119, glucose: 99 })).toEqual([]);
    expect(out({ systolic: 130, glucose: 100 })).toEqual(['systolic', 'glucose']);
    expect(organs({ manual: { waist: 90 } })).toEqual([]);
    expect(buildReport(day({ manual: { waist: 90 } }), settings).measures[0].state).toBe('high');
    expect(buildReport(day({ manual: { waist: 90 } }), { ...settings, heightCm: undefined }).measures[0].state).toBe('none');
  });
  it('highlights only what a tradition links, never an organ for a measurement such as glucose', () => {
    expect(organs({ manual: { systolic: 170, glucose: 200, oxygen: 85, breathing: 28 } })).toEqual([]);
    expect(organs({ manual: { heartRate: 110 } })).toEqual(['heart']);
  });
  it('keeps left and right pain apart, counts one limb as one sign, and still reads old days', () => {
    const labels = (pain: Day['pain']) => buildReport(day({ pain }), settings).signs.map((x) => x.label);
    expect(labels({ leftKnee: 6, rightKnee: 4, leftShin: 3 })).toEqual(['pain up to 6/10 (right knee, left knee)']);
    expect(labels({ rightElbow: 5, leftHeel: 5 })).toEqual(['pain 5/10 (right elbow)', 'pain 5/10 (left heel)']);
    expect(labels({ neck: 5 })).toEqual(['pain 5/10 (neck and shoulders)']);
    expect(labels({ neckOnly: 5 })).toEqual(['pain 5/10 (neck)']);
    expect(new Set(PAIN_AREAS.map((a) => a.id)).size).toBe(PAIN_AREAS.length);
    expect(flags({ pain: { abdomen: 3 } })).toEqual([]);
    expect(flags({ pain: { abdomen: 4 } })).toEqual(['Abdominal pain']);
  });
  it('names no disease in any warning', () => {
    const days: Partial<Day>[] = [
      ...[{ systolic: 131 }, { systolic: 150 }, { systolic: 190 }, { oxygen: 93 }, { oxygen: 85 }, { glucose: 50 }, { glucose: 65 }, { glucose: 110 },
        { glucose: 130 }, { glucose: 260 }, { temperature: 34 }, { temperature: 38.5 }, { temperature: 40 }, { heartRate: 35 }, { heartRate: 130 }, { breathing: 28 }].map((manual) => ({ manual })),
      ...['black', 'red', 'pale'].map((color) => ({ stool: [{ id: 'a', time: '07:00', color }] })),
      ...['red', 'brown'].map((color) => ({ urine: [{ id: 'a', time: '07:00', color }] })),
      { choices: { skin: 'yellowish' } }, { choices: { vision: 'double' } }, { choices: { vision: 'blurry' } }, { abdomen: { navel: 'lump' } }, { abdomen: { navel: 'painful' } }, { pain: { chest: 5, head: 9 } }, { scales: { happiness: 1 } },
    ];
    for (const d of days) {
      const found = buildReport(day(d), settings).flags;
      expect(found.length, JSON.stringify(d)).toBeGreaterThan(0);
      for (const f of found) {
        expect(`${f.title} ${f.text}`).not.toMatch(/diabet|hypotherm|jaundice|hypertens|stage \d|infection|stones|disease|bleeding|bile/i);
        expect(f.text).toMatch(/doctor|emergency|medical help/i);
      }
    }
  });
  it('raises warnings', () => {
    expect(flags({ manual: { systolic: 180, diastolic: 120 } })).toEqual(['Blood pressure well above the usual range']);
    expect(flags({ manual: { systolic: 181 } })).toEqual(['Very high blood pressure']);
    expect(flags({ manual: { oxygen: 89 } })).toEqual(['Low oxygen']);
    expect(['clear', 'tired', 'light', 'blurry', 'double'].map((vision) => flags({ choices: { vision } }))).toEqual([[], [], [], ['Blurry vision'], ['Double vision']]);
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
        row.slice(2, 6).forEach((p, i) => p && expect(PATTERNS[keys[i]], `${field}.${option}`).toHaveProperty(p as string));
      }
    }
  });
  it('counts a slightly stuffy nose as half a stuffy nose', () => {
    const lungs = (stuffyNose: string) => organs({ choices: { stuffyNose, skin: 'dry' } }).includes('lungs');
    expect([lungs('no'), lungs('little'), lungs('yes')]).toEqual([false, false, true]);
    const first = (stuffyNose: string) => buildReport(day({ choices: { stuffyNose, lips: 'dry' } }), settings);
    expect(first('little').signs.map((x) => x.weight).sort()).toEqual([0.5, 1]);
    expect(first('little').traditions[0].patterns[0].because).toEqual(['dry lips']);
    const score = (stuffyNose: string) => trends(() => day({ choices: { stuffyNose } }), '2026-12-27', settings).find((x) => x.id === 'stuffyNose')!.points[6]!.score;
    expect(['no', 'little', 'yes'].map(score)).toEqual([0, 0.5, 1]);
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
  it('plans one message every evening: the report if today has entries, otherwise a reminder', () => {
    const now = new Date(2026, 11, 26, 14);
    const full = planEvenings(true, now), blank = planEvenings(false, now), late = planEvenings(true, new Date(2026, 11, 26, 21));
    expect(full[0]).toEqual({ dayKey: '2026-12-26', date: new Date(2026, 11, 26, 21), kind: 'report' });
    expect(blank[0].kind).toBe('fill');
    expect(full.slice(1).every((m) => m.kind === 'fill')).toBe(true);
    expect(new Set(full.map((m) => m.dayKey)).size).toBe(DAYS_AHEAD);
    expect(late[0].dayKey).toBe('2026-12-27');
  });
  it('collects written days, newest first, and skips blank ones', () => {
    expect(journal([
      ['2026-12-24', day({ notes: { majorThings: 'Moved house' } })], ['2026-12-25', emptyDay()],
      ['2026-12-26', day({ notes: { gracefulThought: ' Calm sea ' } })],
    ]).map((d) => [d.key, d.entries[0].grateful, d.entries[0].major, d.entries[0].time])).toEqual([
      ['2026-12-26', 'Calm sea', undefined, undefined], ['2026-12-24', undefined, 'Moved house', undefined],
    ]);
  });
  it('reads the dosha from height and weight, and needs both', () => {
    const at = (weightKg?: number, heightCm: number | undefined = 200) => doshaOf({ heightCm, weightKg });
    expect(at()).toBeUndefined(); expect(doshaOf({ weightKg: 70 })).toBeUndefined();
    // At 200 cm the ratio is weight / 4, so these sit exactly on the limits.
    expect([73.9, 74, 80, 92, 100].map((w) => at(w)!.name)).toEqual(['Vata', 'Vata-Pitta', 'Pitta', 'Pitta-Kapha', 'Kapha']);
    expect([73.9, 74, 119.9, 120].map((w) => !!at(w)!.note)).toEqual([true, false, false, true]);
  });
  it('a written thought counts as an entry', () => {
    expect(hasEntries(day({ notes: { gracefulThought: 'Sea at sunrise' } }))).toBe(true);
  });
});

/** Runs the real phone code against a stand-in for the notification system. */
describe('planning on the phone', () => {
  it('keeps one message per evening, switches tonight, and clears when turned off', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 26, 14), toFake: ['Date'] });
    const { planMessage } = await import('../reminder/index.native');
    await planMessage(true, false);
    expect(box.size).toBe(DAYS_AHEAD); expect(box.get('evening-2026-12-26')).toBe('fill');
    box.calls = 0;
    await Promise.all([planMessage(true, true), planMessage(true, true)]);
    expect(box.size).toBe(DAYS_AHEAD); expect(box.get('evening-2026-12-26')).toBe('report'); expect(box.calls).toBe(1);
    vi.setSystemTime(new Date(2026, 11, 27, 8));
    await planMessage(true, false);
    expect(box.get('evening-2026-12-27')).toBe('fill'); expect(box.size).toBe(DAYS_AHEAD);
    await planMessage(false, true);
    expect(box.size).toBe(0);
    vi.useRealTimers();
  });
});

describe('watch code in Expo Go', () => {
  it.each(['ios', 'android'])('%s never loads the health library there', async (platform) => {
    vi.resetModules();
    vi.doMock('expo', () => ({ isRunningInExpoGo: () => true }));
    const watch = platform === 'ios' ? await import('../watch/index.ios') : await import('../watch/index.android');
    expect([await watch.available(), await watch.connect(), await watch.read('2026-12-27')]).toEqual([false, false, {}]);
    vi.doUnmock('expo');
  });
});

describe('saving many times a day', () => {
  const save = (d: Day, section: Parameters<typeof saveSection>[1], time: string): Day => ({ ...d, ...saveSection(d, section, time, time) });
  it('empties only that section, keeps each time, and ignores an empty form', () => {
    let d = day({ scales: { stress: 8 }, notes: { gracefulThought: 'Sun' }, choices: { lips: 'dry' }, cravings: ['sweet'] });
    d = save(d, 'mental', '08:10');
    expect([d.scales, d.notes, d.cravings, d.choices]).toEqual([{}, {}, [], { lips: 'dry' }]);
    expect(save(d, 'mental', '09:00').records).toHaveLength(1);
    d = save({ ...d, scales: { stress: 2 }, notes: { majorThings: 'New client' } }, 'mental', '19:30');
    expect(journal([['2026-12-27', d]])[0].entries.map((e) => [e.time, e.grateful, e.major, e.rest])).toEqual([
      ['19:30', undefined, 'New client', 'Stress 2/10'], ['08:10', 'Sun', undefined, 'Stress 8/10, Cravings: sweet'],
    ]);
    expect(wholeDay(d).scales.stress).toBe(2);
    expect(hasEntries(wholeDay(d))).toBe(true);
  });
  it('keeps "nothing" apart from real cravings', () => {
    expect([toggleCraving(['sweet', 'salty'], 'nothing'), toggleCraving(['nothing'], 'sour'), toggleCraving(['nothing'], 'nothing')]).toEqual([['nothing'], ['sour'], []]);
    const d = save({ ...save(day({ cravings: ['nothing'] }), 'mental', '08:00'), cravings: ['sweet'] }, 'mental', '18:00');
    expect(wholeDay(d).cravings).toEqual(['sweet']);
    expect(buildReport(day({ cravings: ['nothing'], choices: { voiceStrength: 'deep' } }), settings).signs).toEqual([]);
  });
  it('keeps a voice answer that was saved under Thoughts, also after that record is edited', () => {
    const old = { id: 'a', time: '08:00', section: 'mental' as const, values: { scales: { stress: 3 }, choices: { voiceStrength: 'weak' } } };
    const edited = editRecord(old, () => ({ scales: { stress: 5 } }));
    expect(edited.values).toEqual({ scales: { stress: 5 }, choices: { voiceStrength: 'weak' } });
    expect(recorded(day({ records: [edited] }), settings).find((x) => x.id === 'externals')!.items[0].text).toBe('Voice: weak');
  });
  it('uses the latest reading but still warns about a dangerous earlier one', () => {
    let d = save(day({ manual: { systolic: 190, diastolic: 100 } }), 'vitals', '08:00');
    d = save({ ...d, manual: { systolic: 118, diastolic: 76 } }, 'vitals', '20:00');
    const r = buildReport(d, settings);
    expect(r.measures.map((m) => m.value)).toEqual([118, 76]);
    expect(r.flags.map((f) => f.title)).toEqual(['Very high blood pressure at 08:00']);
    expect(asDay(d.records[0]).manual.systolic).toBe(190);
  });
});

describe('week graph and drinks', () => {
  const week: Record<string, Day> = {
    '2026-12-27': day({
      scales: { stress: 10, happiness: 10, energyAfterEating: 1 }, choices: { throatMucus: 'little', stuffyNose: 'yes', darkCircles: 'no' },
      urine: ['clear', 'dark', 'brown'].map((color) => ({ id: color, time: '08:00', color })), manual: { heartRate: 70, waist: 108 },
      drinks: [['water', 500], ['water', 750], ['coffee', 100], ['alcohol', 330]].map(([kind, ml], i) => ({ id: `${i}`, hour: 9, kind: String(kind), ml: Number(ml) })),
    }),
    '2026-12-25': day({ records: [2, 4].map((stress, i) => ({ id: `${i}`, time: `0${i}:00`, section: 'mental' as const, values: { scales: { stress } } })) }),
  };
  const get = (k: string) => week[k] ?? emptyDay();
  const lines = trends(get, '2026-12-27', settings);
  const last = (id: string) => lines.find((l) => l.id === id)?.points[6]?.score;
  it('draws each answer at its real level and knows which end is good', () => {
    expect(lines.filter((l) => l.highIsGood).map((l) => l.id)).toEqual(['happiness', 'energyAfterEating']);
    expect([last('stress'), last('happiness'), last('energyAfterEating')]).toEqual([1, 1, 0]);
    expect([last('throatMucus'), last('stuffyNose'), last('darkCircles')]).toEqual([0.5, 1, 0]);
    expect(last('urine')).toBeCloseTo(0.495); // clear and dark; brown is not on the scale
    expect([last('heartRate'), last('waist')]).toEqual([0, 1]);
    expect([vitalScore('oxygen', 95, settings), vitalScore('systolic', 200, settings), vitalScore('sleep', 5.5, settings)]).toEqual([0, 1, 0.5]);
    expect(vitalScore('waist', 90, { ...settings, heightCm: undefined })).toBeUndefined();
  });
  it('marks a day red exactly when the list does', () => {
    const point = (d: Partial<Day>) => trends(() => day(d), '2026-12-27', settings)[0].points[6]!.out;
    expect([119, 120].map((systolic) => point({ manual: { systolic } }))).toEqual([false, true]);
    expect([6, 7].map((stress) => point({ scales: { stress } }))).toEqual([false, true]);
  });
  it('measures the time between stools', () => {
    const now = new Date(2026, 11, 27, 15), at = (...times: string[]) => day({ scales: { stress: 1 }, stool: times.map((time) => ({ id: time, time })) });
    const gap = (days: Record<string, Day>, key = '2026-12-27') => stoolGap((k) => days[k] ?? emptyDay(), key, now);
    const three = { '2026-12-24': at('08:00', '09:00'), '2026-12-25': at(), '2026-12-26': at(), '2026-12-27': at() };
    expect(gap(three, '2026-12-25')).toEqual({ hours: 39, ongoing: true, level: 1 }); // to midnight
    expect(gap(three, '2026-12-26')).toMatchObject({ hours: 63, level: 2 });
    expect(gap(three)).toEqual({ hours: 78, ongoing: true, level: 3 }); // today runs to now
    expect(gap({ ...three, '2026-12-27': at('07:00', '14:00') })).toEqual({ hours: 70, ongoing: false, level: 2 });
    expect([30, 31, 54, 55, 74, 75].map(levelOf)).toEqual([0, 1, 1, 2, 2, 3]);
  });
  it('does not guess across days without entries', () => {
    const only = (key: string, time: string) => (k: string) => (k === key ? day({ stool: [{ id: 'a', time }] }) : k === '2026-12-27' ? day({ scales: { stress: 1 } }) : k === '2026-12-26' ? day({ watch: { sleep: { value: 7, fromWatch: true } } }) : emptyDay());
    expect(stoolGap(only('2026-12-25', '08:00'), '2026-12-27', new Date(2026, 11, 27, 15))).toBeUndefined();
    expect(stoolGap(() => emptyDay(), '2026-12-27')).toBeUndefined();
  });
  it('treats more than 74 hours as constipation everywhere in the report', () => {
    const d = day({ scales: { stress: 1 } }), gap = { hours: 78, ongoing: true, level: 3 as const }, r = buildReport(d, settings, gap);
    expect(recorded(d, settings, gap).at(-1)).toEqual({ id: 'elimination', title: 'Bowel & Bladder', items: [{ text: 'Constipation: 78 h since the last stool', out: true }] });
    expect(r.organs.map((o) => o.id)).toEqual(['largeIntestine']); expect(r.flags.map((f) => f.title)).toEqual(['Constipation']);
    expect(buildReport(d, settings, { hours: 60, ongoing: true, level: 2 }).organs).toEqual([]);
  });
  it('averages several records in a day, leaves gaps, and skips what was never logged', () => {
    const stress = lines.find((l) => l.id === 'stress')!;
    expect(stress.points.map((p) => p?.text)).toEqual([undefined, undefined, undefined, undefined, '3', undefined, '10']);
    expect(lines.some((l) => l.id === 'glucose')).toBe(false);
  });
  it('keeps two drink totals', () => {
    expect(drinkTotals(get('2026-12-27'))).toEqual({ water: 1250, other: 430 });
    expect(drinkTrend(get, '2026-12-27').map((d) => d.totals?.water)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, 1250]);
    expect([volume(750), volume(1000), volume(1250)]).toEqual(['750 ml', '1 L', '1.25 L']);
  });
  it('lists what was recorded and marks what is outside the usual', () => {
    const all = recorded(get('2026-12-27'), settings);
    expect(all.map((x) => x.title)).toEqual(['Food & Hydration', 'Thoughts', 'Internals', 'Vitals', 'Bowel & Bladder']);
    expect(all.flatMap((x) => x.items).filter((x) => x.out).map((x) => x.text)).toEqual([
      'Stress 10/10', 'Energy after eating 1/10', 'Morning mucus in the throat: a little', 'Stuffy nose: yes', 'Waist 108 cm', '08:00 Urine, dark yellow', '08:00 Urine, brown',
    ]);
  });
});
