import { isRunningInExpoGo } from 'expo';
import type { WatchData } from './common';

export const sourceName = 'Apple Health';

// Expo Go has no Apple Health code, and even loading the library there stops the app.
// So it is loaded on first use, and only in our own build.
const inExpoGo = isRunningInExpoGo();
const load = () => require('./healthkit') as typeof import('./healthkit');

export const available = async () => !inExpoGo && load().available();
export const connect = async () => !inExpoGo && load().connect();
export const read = async (key: string): Promise<WatchData> => (inExpoGo ? {} : load().read(key));
