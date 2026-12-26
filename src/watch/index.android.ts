import {
  RelationToMeal, SdkAvailabilityStatus, SleepStageType, getGrantedPermissions, getSdkStatus, initialize,
  readRecords, requestPermission, type Permission, type RecordType,
} from 'react-native-health-connect';
import { compact, latest, orEmpty, percentile, preferWatch, windows, type Sample, type WatchData } from './common';
import { unionHours } from './sleep';

export const sourceName = 'Health Connect';

const TYPES = [
  'RestingHeartRate', 'HeartRate', 'BloodPressure', 'RespiratoryRate',
  'BodyTemperature', 'OxygenSaturation', 'BloodGlucose', 'SleepSession',
] as const satisfies RecordType[];

export const available = async () => {
  try { return (await getSdkStatus()) === SdkAvailabilityStatus.SDK_AVAILABLE; } catch { return false; }
};
export async function connect() {
  if (!(await available()) || !(await initialize())) return false;
  const granted = await requestPermission(TYPES.map((recordType): Permission => ({ accessType: 'read', recordType })));
  return granted.length > 0;
}

/** Health Connect device types: 1 watch, 4 ring, 6 fitness band. */
const fromWatch = (r: { metadata?: { device?: { type?: number } } }) => [1, 4, 6].includes(r.metadata?.device?.type ?? 0);

export async function read(key: string): Promise<WatchData> {
  if (!(await available()) || !(await initialize())) return {};
  const allowed = new Set((await getGrantedPermissions()).map((p) => ('recordType' in p ? p.recordType : '')));
  const { start, end, nightStart, nightEnd } = windows(key);
  const records = async <T extends (typeof TYPES)[number]>(type: T, from = start, to = end) =>
    allowed.has(type)
      ? orEmpty(readRecords(type, {
          timeRangeFilter: { operator: 'between', startTime: from.toISOString(), endTime: to.toISOString() },
          ascendingOrder: false, pageSize: 1000,
        }).then((r) => r.records))
      : [];
  const sample = (r: { time: string; metadata?: object }, value: number): Sample =>
    ({ value, fromWatch: fromWatch(r), time: new Date(r.time) });

  const [resting, heart, bp, breath, temp, oxygen, glucose, sleep] = await Promise.all([
    records('RestingHeartRate'), records('HeartRate'), records('BloodPressure'), records('RespiratoryRate'),
    records('BodyTemperature'), records('OxygenSaturation'), records('BloodGlucose'),
    records('SleepSession', nightStart, nightEnd),
  ]);
  const asleep = preferWatch(sleep.map((s) => {
    const awake: number[] = [SleepStageType.AWAKE, SleepStageType.OUT_OF_BED];
    const spans = s.stages?.length
      ? s.stages.filter((x) => !awake.includes(x.stage)).map((x): [Date, Date] => [new Date(x.startTime), new Date(x.endTime)])
      : [[new Date(s.startTime), new Date(s.endTime)] as [Date, Date]];
    return { fromWatch: fromWatch(s), spans };
  }));
  const hours = unionHours(asleep.flatMap((s) => s.spans));

  return compact({
    heartRate: latest(resting.map((r) => sample(r, r.beatsPerMinute)))
      ?? percentile(heart.flatMap((r) => r.samples.map((s) => ({ value: s.beatsPerMinute, fromWatch: fromWatch(r), time: new Date(s.time) }))), 0.2),
    systolic: latest(bp.map((r) => sample(r, r.systolic.inMillimetersOfMercury))),
    diastolic: latest(bp.map((r) => sample(r, r.diastolic.inMillimetersOfMercury))),
    breathing: percentile(breath.map((r) => sample(r, r.rate)), 0.5),
    temperature: latest(temp.map((r) => sample(r, r.temperature.inCelsius)), 1),
    oxygen: percentile(oxygen.map((r) => sample(r, r.percentage)), 0.5),
    glucose: latest(glucose.filter((r) => r.relationToMeal === RelationToMeal.FASTING).map((r) => sample(r, r.level.inMilligramsPerDeciliter))),
    sleep: hours > 0 ? { value: hours, fromWatch: asleep[0].fromWatch } : undefined,
  });
}
