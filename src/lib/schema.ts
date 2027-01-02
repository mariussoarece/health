import type { Day, SectionId, VitalId } from './types';

export type Option = { id: string; label: string; swatch?: string };
export type Field =
  | { kind: 'choice'; id: string; label: string; options: Option[] }
  | { kind: 'scale'; id: string; label: string; low: string; high: string }
  | { kind: 'text'; id: string; label: string; placeholder: string }
  | { kind: 'cravings'; id: string; label: string; options: Option[] };

const o = (id: string, label: string, swatch?: string): Option => ({ id, label, swatch });
const yesNo = [o('no', 'No'), o('yes', 'Yes')];

/** An answer of its own: it cannot be picked together with a craving. */
export const NO_CRAVING = 'nothing';
export const toggleCraving = (now: string[], id: string): string[] =>
  now.includes(id) ? now.filter((x) => x !== id) : id === NO_CRAVING ? [id] : [...now.filter((x) => x !== NO_CRAVING), id];

export const SECTIONS: { id: SectionId; title: string; hint: string }[] = [
  { id: 'food', title: 'Food & Hydration', hint: 'What you ate and drank, hour by hour' },
  { id: 'mental', title: 'Thoughts', hint: 'Your day in words, mood, energy, vision, cravings' },
  { id: 'externals', title: 'Externals', hint: 'Lips, skin, tongue, eyes, voice' },
  { id: 'internals', title: 'Internals', hint: 'Throat, nose, whites of the eyes' },
  { id: 'vitals', title: 'Vitals', hint: 'From your watch, or typed in' },
  { id: 'physical', title: 'Sensations', hint: 'Abdomen and pain' },
  { id: 'elimination', title: 'Bowel & Bladder', hint: 'Stool and urine' },
];

export const FIELDS: Partial<Record<SectionId, Field[]>> = {
  externals: [
    { kind: 'choice', id: 'lips', label: 'Lips', options: [o('moist', 'Moist'), o('dry', 'Dry'), o('cracked', 'Cracked'), o('pale', 'Pale')] },
    { kind: 'choice', id: 'skin', label: 'Skin', options: [o('normal', 'Normal'), o('dry', 'Dry'), o('oily', 'Oily'), o('pale', 'Pale'), o('flushed', 'Flushed'), o('yellowish', 'Yellowish'), o('rash', 'Itchy or rash')] },
    { kind: 'choice', id: 'tongueColor', label: 'Tongue color', options: [o('pink', 'Pink', '#E79A9A'), o('pale', 'Pale', '#F0CFCB'), o('red', 'Red', '#CB4545'), o('purple', 'Purple', '#8C5A7E')] },
    { kind: 'choice', id: 'tongueCoating', label: 'Tongue coating', options: [o('thin', 'Thin white'), o('none', 'None at all'), o('thick', 'Thick white'), o('yellow', 'Yellow')] },
    { kind: 'choice', id: 'tongueForm', label: 'Tongue form', options: [o('normal', 'Normal'), o('swollen', 'Swollen'), o('toothmarks', 'Tooth marks'), o('thin', 'Thin'), o('cracked', 'Cracked')] },
    { kind: 'choice', id: 'eyes', label: 'Eyes', options: [o('clear', 'Clear'), o('dry', 'Dry'), o('red', 'Red'), o('watery', 'Watery'), o('itchy', 'Itchy')] },
    { kind: 'choice', id: 'voiceStrength', label: 'Voice', options: [o('steady', 'Steady'), o('deep', 'Deep'), o('weak', 'Weak'), o('strained', 'Tense or shaky')] },
    { kind: 'choice', id: 'voicePitch', label: 'Voice pitch', options: [o('usual', 'As usual'), o('lower', 'Lower'), o('higher', 'Higher'), o('hoarse', 'Hoarse')] },
  ],
  internals: [
    { kind: 'choice', id: 'throatMucus', label: 'Morning mucus in the throat', options: [o('none', 'None'), o('little', 'A little'), o('lot', 'A lot')] },
    { kind: 'choice', id: 'stuffyNose', label: 'Stuffy nose', options: [o('no', 'No'), o('little', 'A little'), o('yes', 'Yes')] },
    { kind: 'choice', id: 'eyeWhites', label: 'Color of the eye whites', options: [o('white', 'White', '#FBFBF8'), o('reddish', 'Reddish', '#EDB9B4'), o('yellowish', 'Yellowish', '#EBD98A'), o('dull', 'Dull gray', '#C9CBCB')] },
    { kind: 'choice', id: 'eyeShape', label: 'Shape of the eyes', options: [o('usual', 'As usual'), o('puffy', 'Puffy'), o('sunken', 'Sunken')] },
    { kind: 'choice', id: 'darkCircles', label: 'Dark circles', options: yesNo },
  ],
  mental: [
    { kind: 'text', id: 'majorThings', label: 'Major things that happened today', placeholder: 'What marked your day?' },
    // The id keeps its first spelling so thoughts already saved on a phone stay readable.
    { kind: 'text', id: 'gracefulThought', label: 'Today’s grateful thought', placeholder: 'What are you grateful for today?' },
    { kind: 'scale', id: 'brainFog', label: 'Brain fog', low: 'Clear', high: 'Very foggy' },
    { kind: 'scale', id: 'stress', label: 'Stress', low: 'Calm', high: 'Very stressed' },
    { kind: 'scale', id: 'happiness', label: 'Happiness', low: 'Low', high: 'Very happy' },
    { kind: 'scale', id: 'energyAfterEating', label: 'Energy after eating', low: 'Very sleepy', high: 'Energized' },
    { kind: 'scale', id: 'generalEnergy', label: 'General energy', low: 'Drained', high: 'Full of energy' },
    { kind: 'choice', id: 'vision', label: 'Vision', options: [o('clear', 'Clear'), o('blurry', 'Blurry'), o('tired', 'Tired'), o('light', 'Sensitive to light'), o('double', 'Double')] },
    { kind: 'cravings', id: 'cravings', label: 'Cravings', options: [o(NO_CRAVING, 'Nothing'), o('sweet', 'Sweet'), o('salty', 'Salty'), o('sour', 'Sour'), o('bitter', 'Bitter'), o('spicy', 'Spicy')] },
  ],
};

export const URINE_COLORS = [
  o('clear', 'Clear', '#F6F8F4'), o('pale', 'Pale yellow', '#F6EDA6'), o('yellow', 'Yellow', '#F1D94E'),
  o('dark', 'Dark yellow', '#D9A520'), o('orange', 'Orange', '#DE7E22'), o('brown', 'Brown', '#6E431F'),
  o('red', 'Pink or red', '#C4555A'), o('cloudy', 'Cloudy', '#DAD6C0'),
];
export const STOOL_COLORS = [
  o('brown', 'Brown', '#7A4E2B'), o('yellow', 'Yellow', '#C9A03A'), o('green', 'Green', '#64752F'),
  o('black', 'Black', '#1F1B19'), o('red', 'Red', '#A5342E'), o('pale', 'Pale or clay', '#DDD0B8'),
];
/** The seven types of the Bristol stool form scale, in the app's own words. */
export const STOOL_TYPES = [
  '', 'Hard pellets', 'Lumpy log', 'Log with cracks', 'Smooth and soft', 'Soft pieces', 'Mushy', 'Watery',
];

/** Laid out as you see your own abdomen in a drawing: your right side is on the left. */
export const ABDOMEN_REGIONS = [
  o('rightUpper', 'Right ribs'), o('epigastric', 'Above navel'), o('leftUpper', 'Left ribs'),
  o('rightFlank', 'Right side'), o('navel', 'Navel'), o('leftFlank', 'Left side'),
  o('rightLower', 'Lower right'), o('lowerMiddle', 'Below navel'), o('leftLower', 'Lower left'),
];
export const ABDOMEN_STATES = [
  o('soft', 'Soft'), o('tight', 'Tight'), o('bloated', 'Bloated'), o('tender', 'Tender'), o('painful', 'Painful'), o('lump', 'A lump'),
];
/** Places in the middle of the body. */
export const PAIN_CENTER = [
  o('head', 'Head'), o('throat', 'Throat'), o('neckOnly', 'Neck'), o('chest', 'Chest'), o('upperBack', 'Upper back'),
  o('lowerBack', 'Lower back'), o('abdomen', 'Abdomen'), o('pelvis', 'Pelvis'), o('joints', 'Joints'),
];
/** Places that exist twice, from the shoulder down. `group` is what they count as in the report. */
export const PAIN_SIDES = [
  { part: 'Shoulder', group: 'neck' },
  ...['Arm', 'Elbow', 'Forearm', 'Wrist', 'Hand'].map((part) => ({ part, group: 'arms' })),
  ...['Hip', 'Thigh', 'Knee', 'Shin', 'Calf', 'Ankle', 'Heel', 'Foot'].map((part) => ({ part, group: 'legs' })),
].map(({ part, group }) => ({ part, group, right: o(`right${part}`, `Right ${part.toLowerCase()}`), left: o(`left${part}`, `Left ${part.toLowerCase()}`) }));
/** No longer offered, but days saved with them must stay readable. */
export const PAIN_OLD = [o('neck', 'Neck and shoulders'), o('arms', 'Arms and hands'), o('legs', 'Legs and feet')];
export const PAIN_AREAS = [...PAIN_CENTER, ...PAIN_SIDES.flatMap((x) => [x.right, x.left]), ...PAIN_OLD];
/** Several sore places on the same limbs are one sign, not many. */
export const painGroup = (area: string): string =>
  area === 'neckOnly' ? 'neck' : PAIN_SIDES.find((x) => x.right.id === area || x.left.id === area)?.group ?? area;

export type Vital = {
  id: VitalId; label: string; unit: string; typical: string;
  min: number; max: number; low?: number; high?: number; decimals: number;
  /** Values outside this are treated as typing mistakes. */
  accept: [number, number];
};
/** low/high: the typical resting-adult range, both ends included. */
export const VITALS: Vital[] = [
  { id: 'heartRate', label: 'Heart rate', unit: 'bpm', typical: '60–100, often lower if fit', min: 40, max: 140, low: 60, high: 100, decimals: 0, accept: [20, 250] },
  { id: 'systolic', label: 'Blood pressure, upper', unit: 'mmHg', typical: 'Below 120 (AHA)', min: 80, max: 200, high: 119, decimals: 0, accept: [50, 300] },
  { id: 'diastolic', label: 'Blood pressure, lower', unit: 'mmHg', typical: 'Below 80 (AHA)', min: 40, max: 130, high: 79, decimals: 0, accept: [30, 200] },
  { id: 'breathing', label: 'Breathing', unit: '/min', typical: '12–20', min: 6, max: 32, low: 12, high: 20, decimals: 0, accept: [4, 70] },
  { id: 'temperature', label: 'Temperature', unit: '°C', typical: 'About 36.1–37.2', min: 35, max: 41, low: 36.1, high: 37.2, decimals: 1, accept: [30, 44] },
  { id: 'oxygen', label: 'Oxygen saturation', unit: '%', typical: '95–100', min: 85, max: 100, low: 95, high: 100, decimals: 0, accept: [50, 100] },
  { id: 'glucose', label: 'Fasting glucose', unit: 'mg/dL', typical: '70–99 (ADA)', min: 40, max: 200, low: 70, high: 99, decimals: 0, accept: [20, 700] },
  { id: 'waist', label: 'Waist', unit: 'cm', typical: 'Less than half your height (NICE)', min: 50, max: 150, decimals: 0, accept: [40, 250] },
  { id: 'sleep', label: 'Sleep', unit: 'h', typical: '7–9 hours', min: 0, max: 12, low: 7, high: 9, decimals: 1, accept: [0, 24] },
];
export const vitalById = (id: VitalId) => VITALS.find((v) => v.id === id)!;

/** What the person typed wins; otherwise the watch; otherwise nothing. */
export const vitalValue = (day: Day, id: VitalId): number | undefined =>
  day.manual[id] ?? day.watch[id]?.value;

const labelOf = (list: Option[], id?: string) => list.find((x) => x.id === id)?.label;
export { labelOf };

export type Progress = { done: number; total: number; text: string };
export function progress(day: Day, id: SectionId): Progress {
  const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  if (id === 'food') {
    const n = Object.keys(day.food).length;
    const parts = [];
    if (n) parts.push(count(n, 'meal or snack', 'meals and snacks'));
    if (day.drinks.length) parts.push(count(day.drinks.length, 'drink'));
    return { done: n + day.drinks.length, total: 0, text: parts.join(', ') };
  }
  if (id === 'elimination') {
    const parts = [];
    if (day.stool.length) parts.push(count(day.stool.length, 'stool'));
    if (day.urine.length) parts.push(count(day.urine.length, 'urine entry', 'urine entries'));
    return { done: day.stool.length + day.urine.length, total: 0, text: parts.join(', ') };
  }
  if (id === 'physical') {
    const a = Object.keys(day.abdomen).length, p = Object.keys(day.pain).length;
    const parts = [];
    if (a) parts.push(count(a, 'abdomen area'));
    if (p) parts.push(`pain in ${count(p, 'place')}`);
    return { done: a + p, total: 0, text: parts.join(', ') };
  }
  if (id === 'vitals') {
    const n = VITALS.filter((v) => vitalValue(day, v.id) !== undefined).length;
    return { done: n, total: VITALS.length, text: n ? `${n} of ${VITALS.length} filled` : '' };
  }
  const fields = FIELDS[id]!;
  const n = fields.filter((f) =>
    f.kind === 'choice' ? day.choices[f.id] : f.kind === 'scale' ? day.scales[f.id] : f.kind === 'text' ? day.notes[f.id] : day.cravings.length).length;
  return { done: n, total: fields.length, text: n ? `${n} of ${fields.length} filled` : '' };
}

/** True once the person or the watch has given us anything to report on. */
export const hasEntries = (day: Day) => SECTIONS.some((s) => progress(day, s.id).done > 0);
