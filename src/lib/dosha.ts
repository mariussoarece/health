import type { Settings } from './types';

export type Dosha = { name: string; build: string; meaning: string; note?: string };

const VATA = 'Vata is air and space: light, quick, dry. In balance it is lively and creative; out of balance, restless and cold.';
const PITTA = 'Pitta is fire: warm, sharp, driven. In balance it digests well and focuses easily; out of balance, irritable and overheated.';
const KAPHA = 'Kapha is earth and water: steady, strong, calm. In balance it has stamina and patience; out of balance, heavy and slow.';

/**
 * Upper weight-for-height limits (kg/m²), lightest build first. The two mixed
 * bands sit where builds overlap. Ayurveda gives no numbers: these cut points are ours.
 */
const BANDS: { below: number; name: string; build: string; meaning: string }[] = [
  { below: 18.5, name: 'Vata', build: 'a light, slender build', meaning: VATA },
  { below: 20, name: 'Vata-Pitta', build: 'a slim build', meaning: `${VATA} ${PITTA}` },
  { below: 23, name: 'Pitta', build: 'a medium build', meaning: PITTA },
  { below: 25, name: 'Pitta-Kapha', build: 'a medium to solid build', meaning: `${PITTA} ${KAPHA}` },
  { below: Infinity, name: 'Kapha', build: 'a solid, broad build', meaning: KAPHA },
];

/** The dosha that this height and weight point to, or nothing until both are filled in. */
export function doshaOf({ heightCm, weightKg }: Pick<Settings, 'heightCm' | 'weightKg'>): Dosha | undefined {
  if (!heightCm || !weightKg) return undefined;
  const ratio = weightKg / (heightCm / 100) ** 2;
  const { name, build, meaning } = BANDS.find((b) => ratio < b.below)!;
  // World Health Organization adult limits. A dosha must not make these look harmless.
  const note = ratio < 18.5 ? 'This weight is under the usual range for your height. If it is new or not on purpose, talk to a doctor.'
    : ratio >= 30 ? 'This weight is above the usual range for your height. A doctor can tell you if it matters for your health.'
    : undefined;
  return { name, build, meaning, note };
}
