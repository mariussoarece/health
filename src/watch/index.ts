import type { WatchData } from './common';
/** Web and anything else without a health store: every vital is typed in by hand. */
export const sourceName = 'your phone';
export const available = async () => false;
export const connect = async () => false;
export const read = async (_key: string): Promise<WatchData> => ({});
