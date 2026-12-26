import {
  isHealthDataAvailable, queryCategorySamples, queryQuantitySamples, requestAuthorization,
} from '@kingstinct/react-native-healthkit';
import { compact, latest, orEmpty, percentile, preferWatch, windows, type Sample, type WatchData } from './common';
import { unionHours } from './sleep';

export const sourceName = 'Apple Health';

const TYPES = [
  'HKQuantityTypeIdentifierRestingHeartRate', 'HKQuantityTypeIdentifierHeartRate',
  'HKQuantityTypeIdentifierBloodPressureSystolic', 'HKQuantityTypeIdentifierBloodPressureDiastolic',
  'HKQuantityTypeIdentifierRespiratoryRate', 'HKQuantityTypeIdentifierBodyTemperature',
  'HKQuantityTypeIdentifierOxygenSaturation', 'HKQuantityTypeIdentifierBloodGlucose',
  'HKQuantityTypeIdentifierWaistCircumference', 'HKCategoryTypeIdentifierSleepAnalysis',
] as const;
type QuantityType = Exclude<(typeof TYPES)[number], 'HKCategoryTypeIdentifierSleepAnalysis'>;

export const available = async () => isHealthDataAvailable();
/** iOS never tells an app which reads were refused; refused ones simply come back empty. */
export const connect = () => requestAuthorization({ toRead: [...TYPES] });

const fromWatch = (s: { sourceRevision: { productType?: string } }) =>
  s.sourceRevision.productType?.startsWith('Watch') ?? false;

export async function read(key: string): Promise<WatchData> {
  const { start, end, nightStart, nightEnd } = windows(key);
  const samples = async (type: QuantityType, unit: string) => {
    const found = await orEmpty(queryQuantitySamples(type, {
      unit: unit as never, limit: 2000, ascending: false,
      filter: { date: { startDate: start, endDate: end } },
    }));
    return found.map((s) => ({ value: s.quantity, fromWatch: fromWatch(s), time: s.startDate, meta: s.metadata as Record<string, unknown> }));
  };
  const [resting, heart, sys, dia, breath, temp, oxygen, glucose, waist, sleep] = await Promise.all([
    samples('HKQuantityTypeIdentifierRestingHeartRate', 'count/min'),
    samples('HKQuantityTypeIdentifierHeartRate', 'count/min'),
    samples('HKQuantityTypeIdentifierBloodPressureSystolic', 'mmHg'),
    samples('HKQuantityTypeIdentifierBloodPressureDiastolic', 'mmHg'),
    samples('HKQuantityTypeIdentifierRespiratoryRate', 'count/min'),
    samples('HKQuantityTypeIdentifierBodyTemperature', 'degC'),
    samples('HKQuantityTypeIdentifierOxygenSaturation', '%'),
    samples('HKQuantityTypeIdentifierBloodGlucose', 'mg/dL'),
    samples('HKQuantityTypeIdentifierWaistCircumference', 'cm'),
    orEmpty(queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', {
      limit: 0, filter: { date: { startDate: nightStart, endDate: nightEnd } },
    })),
  ]);
  // 0 is "in bed" and 2 is "awake"; every other value is a kind of sleep.
  const asleep = preferWatch(sleep.filter((s) => s.value !== 0 && s.value !== 2)
    .map((s) => ({ fromWatch: fromWatch(s), span: [s.startDate, s.endDate] as [Date, Date] })));
  const hours = unionHours(asleep.map((s) => s.span));
  // Only a reading marked "before a meal" and taken in the morning can count as fasting.
  const fasting: Sample[] = glucose.filter((s) => s.meta?.HKBloodGlucoseMealTime === 1 && s.time.getHours() < 11);

  return compact({
    heartRate: latest(resting) ?? percentile(heart, 0.2),
    systolic: latest(sys), diastolic: latest(dia),
    breathing: percentile(breath, 0.5),
    temperature: latest(temp, 1),
    oxygen: percentile(oxygen.map((s) => ({ ...s, value: s.value <= 1 ? s.value * 100 : s.value })), 0.5),
    glucose: latest(fasting), waist: latest(waist),
    sleep: hours > 0 ? { value: hours, fromWatch: asleep[0].fromWatch } : undefined,
  });
}
