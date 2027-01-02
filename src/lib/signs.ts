import { ABDOMEN_REGIONS, PAIN_AREAS, labelOf, painGroup, vitalValue } from './schema';
import type { StoolGap } from './stool';
import type { Day, OrganId, Settings, TraditionId } from './types';

type Organs = Partial<Record<OrganId, number>>;
type Reading = Partial<Record<TraditionId, string>>;
/** `weight` is how much it counts when the traditions weigh the day: 1, or 0.5 for "a little". */
export type Sign = { label: string; organs: Organs; reading: Reading; weight: number };

/**
 * One rule per sign: [text, organs with weight, Ayurveda, Chinese, Unani, Kampo, weight of the sign if not 1].
 * Weight 2 highlights an area on its own; weight 1 needs a second sign.
 * Organs count only on signs that at least one tradition reads.
 * Red-flag advice lives in flags.ts, not here.
 */
type Row = [string, Organs, string?, string?, string?, string?, number?];
const sign = ([label, organs, a, c, u, j, weight = 1]: Row): Sign => ({
  label, organs, weight,
  reading: { ...(a && { ayurveda: a }), ...(c && { chinese: c }), ...(u && { unani: u }), ...(j && { japanese: j }) },
});

export const CHOICE_RULES: Record<string, Record<string, Row>> = {
  lips: {
    dry: ['dry lips', { spleen: 1 }, 'vata', 'dry', 'safra', 'kekkyo'],
    cracked: ['cracked lips', { spleen: 1 }, 'vata', 'dry', 'sauda', 'kekkyo'],
    pale: ['pale lips', { spleen: 1 }, 'vata', 'blood', 'balgham', 'kekkyo'],
  },
  skin: {
    dry: ['dry skin', { lungs: 1 }, 'vata', 'blood', 'sauda', 'kekkyo'],
    oily: ['oily skin', {}, 'kapha', 'damp', 'balgham'],
    pale: ['pale skin', {}, 'kapha', 'blood', 'balgham', 'kekkyo'],
    flushed: ['flushed skin', {}, 'pitta', 'heat', 'dam'],
    yellowish: ['yellowish skin', { liver: 2 }, 'pitta', 'damp', 'safra'],
    rash: ['itchy skin or rash', {}, 'pitta', 'heat', 'dam'],
  },
  tongueColor: {
    pale: ['pale tongue', { spleen: 1 }, 'kapha', 'spleenQi', 'balgham', 'kekkyo'],
    red: ['red tongue', { heart: 1 }, 'pitta', 'heat', 'safra'],
    purple: ['purplish tongue', { heart: 1 }, 'vata', 'stasis', 'sauda', 'oketsu'],
  },
  tongueCoating: {
    none: ['tongue without coating', { stomach: 1 }, 'vata', 'dry', 'safra'],
    thick: ['thick white tongue coating', { stomach: 1, largeIntestine: 1 }, 'kapha', 'damp', 'balgham', 'suitai'],
    yellow: ['yellow tongue coating', { stomach: 1 }, 'pitta', 'heat', 'safra'],
  },
  tongueForm: {
    swollen: ['swollen tongue', { spleen: 1 }, 'kapha', 'damp', 'balgham', 'suitai'],
    toothmarks: ['tooth marks on the tongue', { spleen: 1 }, 'vata', 'spleenQi', 'balgham', 'suitai'],
    thin: ['thin tongue', {}, 'vata', 'blood', 'sauda', 'kekkyo'],
    cracked: ['cracked tongue', { stomach: 1 }, 'vata', 'dry', 'sauda', 'kekkyo'],
  },
  eyes: {
    dry: ['dry eyes', { liver: 1 }, 'vata', 'blood', 'sauda', 'kekkyo'],
    red: ['red eyes', { liver: 1 }, 'pitta', 'heat', 'dam'],
    watery: ['watery eyes', {}, 'kapha', 'damp', 'balgham', 'suitai'],
    itchy: ['itchy eyes', { liver: 1 }, 'pitta', 'heat', 'safra'],
  },
  voicePitch: {
    lower: ['lower voice than usual', {}, 'kapha'],
    higher: ['higher voice than usual', {}, 'vata'],
    hoarse: ['hoarse voice', { lungs: 1 }, 'vata', 'dry'],
  },
  throatMucus: {
    little: ['a little morning mucus', {}, 'kapha', 'damp', 'balgham'],
    lot: ['a lot of morning mucus', { lungs: 1 }, 'kapha', 'damp', 'balgham', 'suitai'],
  },
  stuffyNose: {
    little: ['a slightly stuffy nose', { lungs: 0.5 }, 'kapha', 'damp', 'balgham', 'suitai', 0.5],
    yes: ['stuffy nose', { lungs: 1 }, 'kapha', 'damp', 'balgham', 'suitai'],
  },
  eyeWhites: {
    reddish: ['reddish eye whites', { liver: 1 }, 'pitta', 'heat', 'dam'],
    yellowish: ['yellowish eye whites', { liver: 2 }, 'pitta', 'damp', 'safra'],
    dull: ['dull eye whites', {}, 'kapha', 'blood', 'sauda', 'kekkyo'],
  },
  eyeShape: {
    puffy: ['puffy eyes', { kidneys: 1 }, 'kapha', 'damp', 'balgham', 'suitai'],
    sunken: ['sunken eyes', {}, 'vata', 'dry', 'sauda', 'kekkyo'],
  },
  darkCircles: { yes: ['dark circles', { kidneys: 1 }, 'vata', 'kidney', 'sauda', 'oketsu'] },
  vision: {
    blurry: ['blurry vision', { liver: 1 }, 'vata', 'blood', undefined, 'kekkyo'],
    tired: ['tired vision', { liver: 1 }, 'vata', 'blood', undefined, 'kekkyo'],
    light: ['sensitivity to light', { liver: 1 }, 'pitta', 'heat'],
    double: ['double vision', {}], // For the warnings, not for a traditional reading.
  },
  voiceStrength: {
    weak: ['weak voice', { lungs: 1 }, 'vata', 'spleenQi', 'balgham', 'kikyo'],
    strained: ['tense or shaky voice', {}, 'vata', 'liverQi', 'sauda', 'kiutsu'],
  },
};

const CRAVINGS: Record<string, Row> = {
  sweet: ['craving sweet', { spleen: 1 }, undefined, 'spleenQi'],
  salty: ['craving salty', { kidneys: 1 }, undefined, 'kidney'],
  sour: ['craving sour', { liver: 1 }, undefined, 'liverQi'],
  bitter: ['craving bitter', { heart: 1 }, undefined, 'heat'],
  spicy: ['craving spicy', { lungs: 1 }],
};

export const URINE: Record<string, Row> = {
  clear: ['clear urine', {}, 'kapha', undefined, 'balgham', 'suitai'],
  dark: ['dark yellow urine', { kidneys: 1, bladder: 1 }, 'pitta', 'heat', 'safra'],
  orange: ['orange urine', { kidneys: 1, liver: 1 }, 'pitta', 'heat', 'safra'],
  brown: ['brown urine', { kidneys: 2, liver: 1 }, 'pitta', 'heat', 'safra'],
  red: ['pink or red urine', { kidneys: 2, bladder: 2 }, 'pitta', 'heat', 'dam'],
  cloudy: ['cloudy urine', { bladder: 2 }, 'kapha', 'damp', 'balgham', 'suitai'],
};
export const STOOL_TYPE: Record<number, Row> = {
  1: ['hard, pellet-like stool', { largeIntestine: 2 }, 'vata', 'dry', 'sauda', 'kekkyo'],
  2: ['hard, lumpy stool', { largeIntestine: 2 }, 'vata', 'dry', 'sauda', 'kekkyo'],
  6: ['mushy stool', { largeIntestine: 1, smallIntestine: 1 }, 'pitta', 'spleenQi', 'safra', 'suitai'],
  7: ['watery stool', { largeIntestine: 2, smallIntestine: 1 }, 'pitta', 'spleenQi', 'balgham', 'suitai'],
};
export const STOOL_COLOR: Record<string, Row> = {
  yellow: ['yellow stool', { smallIntestine: 1, pancreas: 1 }, 'pitta', 'heat', 'safra'],
  green: ['green stool', { smallIntestine: 1 }, 'pitta'],
  black: ['black stool', { stomach: 2 }],
  red: ['red stool', { largeIntestine: 2 }, 'pitta', 'heat', 'dam'],
  pale: ['pale stool', { liver: 2, pancreas: 1 }, 'kapha', 'damp', 'balgham'],
};

const ABDOMEN_ORGANS: Record<string, OrganId[]> = {
  rightUpper: ['liver'], epigastric: ['stomach', 'pancreas'], leftUpper: ['spleen', 'stomach'],
  rightFlank: ['largeIntestine', 'kidneys'], navel: ['smallIntestine'], leftFlank: ['largeIntestine', 'kidneys'],
  rightLower: ['largeIntestine'], lowerMiddle: ['bladder'], leftLower: ['largeIntestine'],
};
const ABDOMEN_STATE: Record<string, { weight: number; reading: [string?, string?, string?, string?] }> = {
  tight: { weight: 1, reading: ['vata', 'liverQi', 'sauda', 'kiutsu'] },
  bloated: { weight: 1, reading: ['vata', 'spleenQi', 'balgham', 'kiutsu'] },
  tender: { weight: 2, reading: ['pitta', 'stasis', 'safra', 'oketsu'] },
  painful: { weight: 2, reading: ['pitta', 'stasis', 'safra', 'oketsu'] },
  lump: { weight: 2, reading: [] },
};
const PAIN_ORGANS: Record<string, OrganId[]> = {
  head: ['brain'], chest: ['heart', 'lungs'], upperBack: ['lungs'], lowerBack: ['kidneys'], pelvis: ['bladder'],
};

/** The scale answers that count as a sign, used by the rules below and by the report's list. */
export function scaleIsOut(id: string, n: number): boolean {
  if (id === 'brainFog') return n >= 6;
  if (id === 'stress') return n >= 7;
  if (id === 'happiness') return n <= 3;
  return n <= 4; // energy after eating, general energy
}

/** Every sign in the day that sits outside "usual", each counted once. */
export function readSigns(day: Day, settings: Settings, gap?: StoolGap): Sign[] {
  const rows: Row[] = [];
  const add = (row?: Row) => { if (row) rows.push(row); };

  for (const [field, value] of Object.entries(day.choices)) add(CHOICE_RULES[field]?.[value]);
  for (const c of day.cravings) add(CRAVINGS[c]);
  for (const c of new Set(day.urine.map((u) => u.color))) if (c) add(URINE[c]);
  for (const t of new Set(day.stool.map((s) => s.type))) if (t) add(STOOL_TYPE[t]);
  for (const c of new Set(day.stool.map((s) => s.color))) if (c) add(STOOL_COLOR[c]);

  if (gap?.level === 3) add([`constipation (${gap.hours} h without stool)`, { largeIntestine: 2 }, 'vata', 'dry', 'sauda', 'kiutsu']);

  const { brainFog, stress, happiness, energyAfterEating, generalEnergy } = day.scales;
  if (brainFog !== undefined && scaleIsOut('brainFog', brainFog)) add([`brain fog ${brainFog}/10`, { brain: brainFog >= 8 ? 2 : 1 }, 'kapha', 'damp', 'balgham', 'suitai']);
  if (stress !== undefined && scaleIsOut('stress', stress)) add([`stress ${stress}/10`, { brain: 1, heart: 1 }, 'vata', 'liverQi', 'sauda', 'kiutsu']);
  if (happiness !== undefined && scaleIsOut('happiness', happiness)) add([`happiness ${happiness}/10`, { brain: 1 }, 'vata', 'liverQi', 'sauda', 'kiutsu']);
  if (energyAfterEating !== undefined && scaleIsOut('energyAfterEating', energyAfterEating)) add([`sleepy after eating (energy ${energyAfterEating}/10)`, { stomach: 1, spleen: 1 }, 'kapha', 'spleenQi', 'balgham', 'kikyo']);
  if (generalEnergy !== undefined && scaleIsOut('generalEnergy', generalEnergy)) add([`low energy (${generalEnergy}/10)`, { spleen: 1 }, 'kapha', 'spleenQi', 'balgham', 'kikyo']);

  for (const [region, state] of Object.entries(day.abdomen)) {
    const s = ABDOMEN_STATE[state];
    if (!s) continue;
    const [first, ...rest] = ABDOMEN_ORGANS[region] ?? [];
    const organs: Organs = {};
    if (first) organs[first] = s.weight;
    for (const r of rest) organs[r] = 1;
    const where = labelOf(ABDOMEN_REGIONS, region)!.toLowerCase();
    add([`${state === 'lump' ? 'a lump in the' : state} abdomen (${where})`, organs, ...s.reading]);
  }
  const pains = new Map<string, { level: number; where: string[] }>();
  for (const { id, label } of PAIN_AREAS) {
    const level = day.pain[id];
    if (!level || level < 4) continue;
    const cur = pains.get(painGroup(id));
    pains.set(painGroup(id), { level: Math.max(level, cur?.level ?? 0), where: [...(cur?.where ?? []), label.toLowerCase()] });
  }
  for (const [area, { level, where }] of pains) {
    const organs: Organs = {};
    for (const r of PAIN_ORGANS[area] ?? []) organs[r] = level >= 7 ? 2 : 1;
    add([`pain ${where.length > 1 ? 'up to ' : ''}${level}/10 (${where.join(', ')})`, organs, 'vata', 'stasis', 'sauda', 'oketsu']);
  }

  const v = (id: Parameters<typeof vitalValue>[1]) => vitalValue(day, id);
  const hr = v('heartRate'), sys = v('systolic'), dia = v('diastolic'), br = v('breathing');
  const temp = v('temperature'), ox = v('oxygen'), glu = v('glucose'), waist = v('waist'), sleep = v('sleep');
  if (hr !== undefined && hr > 100) add([`heart rate ${hr} bpm`, { heart: 2 }, 'pitta', 'heat', 'dam']);
  if (hr !== undefined && hr < 50) add([`heart rate ${hr} bpm`, { heart: 1 }, 'kapha', undefined, 'balgham']);
  const high = (sys ?? 0) >= 130 || (dia ?? 0) >= 80;
  const bp = [sys ?? '?', dia ?? '?'].join('/');
  if (high) add([`blood pressure ${bp}`, { heart: 2 }]);
  else if ((sys ?? 0) >= 120) add([`blood pressure ${bp}`, { heart: 1 }]);
  else if ((sys ?? 999) < 90 || (dia ?? 999) < 60) add([`low blood pressure ${bp}`, { heart: 1 }]);
  if (br !== undefined && br > 20) add([`breathing ${br} per minute`, { lungs: 2 }]);
  if (br !== undefined && br < 12) add([`breathing ${br} per minute`, { lungs: 1 }]);
  if (temp !== undefined && temp > 37.2) add([`temperature ${temp} °C`, {}, 'pitta', 'heat', 'dam']);
  if (temp !== undefined && temp < 36.1) add([`temperature ${temp} °C`, {}, 'vata', undefined, 'balgham']);
  if (ox !== undefined && ox < 95) add([`oxygen ${ox}%`, { lungs: 2 }]);
  if (glu !== undefined && glu >= 100) add([`fasting glucose ${glu} mg/dL`, { pancreas: 2 }]);
  if (glu !== undefined && glu < 70) add([`fasting glucose ${glu} mg/dL`, { pancreas: 2 }]);
  if (waist !== undefined && settings.heightCm && waist >= settings.heightCm / 2)
    add([`waist ${waist} cm`, { liver: 1, pancreas: 1 }, 'kapha', 'damp', 'balgham']);
  if (sleep !== undefined && sleep < 7) add([`${sleep} h of sleep`, { brain: sleep < 5 ? 2 : 1 }, 'vata', 'kidney', 'sauda']);

  return rows.map(sign);
}
