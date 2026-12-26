import type { OrganId, TraditionId } from './types';

/**
 * How each tradition would describe a group of signs, in plain words. These are
 * traditional ideas, not medical findings, and the report always says so.
 */
export type Pattern = { name: string; meaning: string; advice: string };

export const TRADITIONS: { id: TraditionId; name: string; idea: string }[] = [
  { id: 'ayurveda', name: 'Ayurveda', idea: 'Looks for which of the three doshas (Vata, Pitta, Kapha) has risen.' },
  { id: 'chinese', name: 'Chinese medicine', idea: 'Looks at qi, blood, fluids, heat and cold.' },
  { id: 'unani', name: 'Unani', idea: 'Looks at the balance of four humors and their temperaments.' },
  { id: 'japanese', name: 'Japanese Kampo', idea: 'Looks at ki, ketsu (blood) and sui (fluids), with weight on the abdomen.' },
];

export const PATTERNS: Record<TraditionId, Record<string, Pattern>> = {
  ayurveda: {
    vata: { name: 'Raised Vata', meaning: 'Dryness, irregularity and restlessness, the qualities of air and space.', advice: 'Tradition favors warm, moist, cooked meals, regular hours and rest.' },
    pitta: { name: 'Raised Pitta', meaning: 'Heat, sharpness and irritation, the qualities of fire.', advice: 'Tradition favors cooling, mild food, less spice and alcohol, and time out of the heat.' },
    kapha: { name: 'Raised Kapha', meaning: 'Heaviness, moisture and slowness, the qualities of earth and water.', advice: 'Tradition favors lighter, warm meals, less dairy and sugar, and more movement.' },
  },
  chinese: {
    spleenQi: { name: 'Weak Spleen qi', meaning: 'Digestion is not turning food into energy well, so tiredness follows.', advice: 'Tradition favors warm cooked food, regular meals and fewer raw or iced things.' },
    damp: { name: 'Dampness or phlegm', meaning: 'Fluids are collecting: mucus, puffiness, coating, heaviness.', advice: 'Tradition favors plain, warm food with less dairy, sugar and fried food.' },
    heat: { name: 'Heat', meaning: 'Signs of excess warmth such as redness, yellow coating or dark urine.', advice: 'Tradition favors cooling vegetables, water, and less alcohol and chili.' },
    dry: { name: 'Dryness, low yin', meaning: 'The body’s moistening side is running short.', advice: 'Tradition favors soups, stewed fruit, enough fluids and earlier nights.' },
    blood: { name: 'Blood deficiency', meaning: 'Paleness and dryness read as too little nourishment from the blood.', advice: 'Tradition favors nourishing cooked meals and rest.' },
    liverQi: { name: 'Stuck Liver qi', meaning: 'Tension and mood are holding the flow of qi back.', advice: 'Tradition favors movement, slow breathing and unhurried meals.' },
    stasis: { name: 'Blood stasis', meaning: 'Fixed pain or a purplish tongue read as blood not moving freely.', advice: 'Tradition favors gentle movement and warmth.' },
    kidney: { name: 'Tired Kidney qi', meaning: 'Reserves look low, often tied to overwork or short sleep.', advice: 'Tradition favors sleep, warmth and a slower pace.' },
  },
  unani: {
    dam: { name: 'Excess Dam (blood)', meaning: 'A hot, moist state: flushing, redness, warmth.', advice: 'Tradition favors lighter meals, less red meat and cooler surroundings.' },
    safra: { name: 'Excess Safra (yellow bile)', meaning: 'A hot, dry state: yellow tones, dark urine, irritation.', advice: 'Tradition favors cooling, moist food and more fluids.' },
    balgham: { name: 'Excess Balgham (phlegm)', meaning: 'A cold, moist state: mucus, puffiness, sluggishness.', advice: 'Tradition favors warm, light food and activity.' },
    sauda: { name: 'Excess Sauda (black bile)', meaning: 'A cold, dry state: dryness, darkness, worry.', advice: 'Tradition favors warm, moist food, company and good sleep.' },
  },
  japanese: {
    kikyo: { name: 'Ki deficiency (kikyo)', meaning: 'Too little vital energy: tiredness, sleepiness after food, a weak voice.', advice: 'Tradition favors rest and easily digested meals.' },
    kiutsu: { name: 'Ki stagnation (kiutsu)', meaning: 'Energy is stuck: tension, low mood, a tight or bloated abdomen.', advice: 'Tradition favors breathing exercises, walking and unwinding.' },
    kekkyo: { name: 'Blood deficiency (kekkyo)', meaning: 'Dry skin, lips or eyes and paleness.', advice: 'Tradition favors nourishing food and looking after sleep.' },
    oketsu: { name: 'Blood stasis (oketsu)', meaning: 'Dark circles, a purplish tongue, or tenderness in the lower abdomen.', advice: 'Tradition favors warmth and regular movement.' },
    suitai: { name: 'Fluid imbalance (suitai)', meaning: 'Water is unevenly spread: swelling, mucus, watery stool.', advice: 'Tradition favors warm drinks over iced ones, and less salt.' },
  },
};

export const ORGANS: Record<OrganId, string> = {
  brain: 'Brain', lungs: 'Lungs', heart: 'Heart', liver: 'Liver', stomach: 'Stomach', spleen: 'Spleen',
  pancreas: 'Pancreas', kidneys: 'Kidneys', smallIntestine: 'Small intestine',
  largeIntestine: 'Large intestine', bladder: 'Bladder',
};
