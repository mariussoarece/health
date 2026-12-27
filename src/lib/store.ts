import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { planMessage } from '../reminder';
import * as watch from '../watch';
import { dayKey } from './dates';
import { journal } from './journal';
import { wholeDay } from './records';
import { hasEntries } from './schema';
import { emptyDay, type Day, type Settings } from './types';

/** Everything lives on this phone. Nothing here talks to a server. */
const DAY = 'day:', SETTINGS = 'settings';
const days = new Map<string, Day>();
let settings: Settings = { watchConnected: false, messageOn: true };
let ready = false, today = dayKey(new Date());
let saveFailed = false;

const listeners = new Set<() => void>();
let version = 0;
const emit = () => { version++; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const parse = <T extends object>(text: string | null, base: T): T => {
  try { return { ...base, ...(text ? JSON.parse(text) : {}) }; } catch { return base; }
};

let starting: Promise<void> | undefined;
export const start = () => (starting ??= (async () => {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(DAY) || k === SETTINGS);
    for (const [key, text] of await AsyncStorage.multiGet(keys)) {
      if (key === SETTINGS) settings = parse(text, settings);
      else days.set(key.slice(DAY.length), parse(text, emptyDay()));
    }
  } catch { saveFailed = true; }
  ready = true; emit();
  AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
  setInterval(() => { if (dayKey(new Date()) !== today) refresh(); }, 30_000);
  refresh();
})());

/** On opening the app: roll over to a new day, read the watch, re-plan tonight's message. */
export function refresh() {
  today = dayKey(new Date()); emit();
  replan();
  void syncWatch(today);
}
const replan = () => { planMessage(settings.messageOn, hasEntries(wholeDay(getDay(today)))).catch(() => {}); };

// Writes to one key are chained so the newest value always lands last.
let writes: Promise<void> = Promise.resolve();
const write = (key: string, value: object) => {
  const text = JSON.stringify(value);
  writes = writes.then(() => AsyncStorage.setItem(key, text)).then(
    () => { if (saveFailed) { saveFailed = false; emit(); } },
    () => { saveFailed = true; emit(); },
  );
};

const EMPTY = emptyDay();
export const getDay = (key: string) => days.get(key) ?? EMPTY;
export function updateDay(key: string, change: (d: Day) => Partial<Day>) {
  const old = getDay(key);
  const next = { ...old, ...change(old) };
  days.set(key, next); write(DAY + key, next); emit();
  if (key === today) replan();
}
export function updateSettings(change: Partial<Settings>) {
  settings = { ...settings, ...change };
  write(SETTINGS, settings); emit(); replan();
}
export async function eraseAll() {
  await writes;
  await AsyncStorage.multiRemove([...[...days.keys()].map((k) => DAY + k), SETTINGS]);
  days.clear(); settings = { watchConnected: false, messageOn: true };
  emit(); replan();
}

export async function syncWatch(key: string) {
  if (!settings.watchConnected) return;
  try {
    const data = await watch.read(key);
    if (JSON.stringify(data) !== JSON.stringify(getDay(key).watch)) updateDay(key, () => ({ watch: data }));
  } catch { /* The fields stay as they were; they can still be typed in. */ }
}
export async function connectWatch() {
  const ok = await watch.connect();
  if (ok) { updateSettings({ watchConnected: true }); await syncWatch(today); }
  return ok;
}

export const useReady = () => useSyncExternalStore(subscribe, () => ready, () => false);
export const useToday = () => useSyncExternalStore(subscribe, () => today, () => today);
export const useSettings = () => useSyncExternalStore(subscribe, () => settings, () => settings);
/** Changes with every edit, for screens that read many days at once. */
export const useVersion = () => useSyncExternalStore(subscribe, () => version, () => version);
export function useJournal() {
  const v = useVersion();
  return useMemo(() => journal(days), [v]);
}
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed, () => false);
export function useDay(key: string) {
  const day = useSyncExternalStore(subscribe, () => getDay(key), () => EMPTY);
  useEffect(() => { void syncWatch(key); }, [key]);
  const update = useCallback((change: (d: Day) => Partial<Day>) => updateDay(key, change), [key]);
  return [day, update] as const;
}
/** Copy without one key: how a picked answer is cleared again. */
export const without = <T extends Record<string, unknown>>(o: T, key: string): T => {
  const { [key]: _, ...rest } = o;
  return rest as T;
};
export const newId = () => Math.random().toString(36).slice(2, 10);
