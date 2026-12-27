export type SectionId =
  | 'food' | 'elimination' | 'externals' | 'internals' | 'mental' | 'physical' | 'vitals';

export type VitalId =
  | 'heartRate' | 'systolic' | 'diastolic' | 'breathing' | 'temperature'
  | 'oxygen' | 'glucose' | 'waist' | 'sleep';

export type OrganId =
  | 'brain' | 'lungs' | 'heart' | 'liver' | 'stomach' | 'spleen' | 'pancreas'
  | 'kidneys' | 'smallIntestine' | 'largeIntestine' | 'bladder';

export type TraditionId = 'ayurveda' | 'chinese' | 'unani' | 'japanese';

export type FoodEntry = { minute: number; text: string };
export type DrinkEntry = { id: string; hour: number; kind: string; ml: number };
export type UrineEntry = { id: string; time: string; color?: string };
export type StoolEntry = { id: string; time: string; type?: number; color?: string };

export type Day = {
  /** Keyed by hour, "0" to "23". */
  food: Record<string, FoodEntry>;
  drinks: DrinkEntry[];
  urine: UrineEntry[];
  stool: StoolEntry[];
  /** One picked option per field id. */
  choices: Record<string, string>;
  /** 1–10 per field id. */
  scales: Record<string, number>;
  /** Free text per field id. Blank ones are not stored. */
  notes: Record<string, string>;
  cravings: string[];
  abdomen: Record<string, string>;
  /** 1–10 per body area. */
  pain: Record<string, number>;
  /** Typed by the person. Always wins over the watch. */
  manual: Partial<Record<VitalId, number>>;
  /** Read from Apple Health / Health Connect. */
  watch: Partial<Record<VitalId, WatchReading>>;
  /** Saved with the Save button, as many a day as you like. */
  records: SavedRecord[];
};

export type SavedValues = Partial<Pick<Day, 'choices' | 'scales' | 'notes' | 'cravings' | 'abdomen' | 'pain' | 'manual'>>;
export type SavedRecord = { id: string; time: string; section: SectionId; values: SavedValues };

export type WatchReading = { value: number; fromWatch: boolean };

export type Settings = { heightCm?: number; weightKg?: number; watchConnected: boolean; messageOn: boolean };

export const emptyDay = (): Day => ({
  food: {}, drinks: [], urine: [], stool: [], choices: {}, scales: {}, notes: {}, cravings: [],
  abdomen: {}, pain: {}, manual: {}, watch: {}, records: [],
});
