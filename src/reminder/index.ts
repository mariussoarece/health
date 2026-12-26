import type { MessageKind } from './when';

/** Web: no notifications. The phone version is in index.native.ts. */
export type Permission = 'granted' | 'denied' | 'undetermined';
export const getPermission = async (): Promise<Permission> => 'denied';
export const askPermission = async (): Promise<Permission> => 'denied';
export const planMessage = async (_on: boolean, _todayHasEntries: boolean): Promise<void> => {};
export const useMessageTap = (_open: (dayKey: string, kind: MessageKind) => void): void => {};
