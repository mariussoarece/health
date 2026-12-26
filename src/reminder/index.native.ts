import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { isDayKey } from '../lib/dates';
import type { Permission } from './index';
import { planEvenings, type MessageKind } from './when';

const CHANNEL = 'daily-report';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

const simplify = (p: { granted: boolean; canAskAgain: boolean }): Permission =>
  p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
const prepare = async () => {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Evening message', importance: Notifications.AndroidImportance.HIGH,
    });
};
export const getPermission = async () => simplify(await Notifications.getPermissionsAsync());
export async function askPermission() {
  await prepare(); // Android 13+ only shows the question once a channel exists.
  return simplify(await Notifications.requestPermissionsAsync());
}

// Shown on the lock screen, so neither carries health details.
const TEXT: Record<MessageKind, { title: string; body: string }> = {
  report: { title: 'Your health report is ready', body: 'Tap to see what your body told you today.' },
  fill: { title: 'How was your day?', body: 'Your body has a story to tell. Take two minutes to write it down.' },
};

// What is planned right now, by day. Unknown until the first run clears the slate.
let planned: Map<string, string> | undefined;
const idOf = (dayKey: string) => `evening-${dayKey}`;

// Calls run one after another, so two quick edits cannot leave two messages behind.
let queue: Promise<void> = Promise.resolve();
export function planMessage(on: boolean, todayHasEntries: boolean): Promise<void> {
  queue = queue.catch(() => {}).then(async () => {
    if (!planned) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      planned = new Map();
    }
    const allowed = on && (await getPermission()) === 'granted';
    const wanted = new Map((allowed ? planEvenings(todayHasEntries, new Date()) : []).map((m) => [m.dayKey, m]));
    for (const key of [...planned.keys()]) {
      if (wanted.has(key)) continue;
      await Notifications.cancelScheduledNotificationAsync(idOf(key));
      planned.delete(key);
    }
    const changed = [...wanted.values()].filter((m) => planned!.get(m.dayKey) !== `${+m.date} ${m.kind}`);
    if (changed.length) await prepare();
    for (const { dayKey, date, kind } of changed) {
      await Notifications.scheduleNotificationAsync({
        identifier: idOf(dayKey), // Same id: replaces the earlier message for that evening.
        content: { ...TEXT[kind], data: { dayKey, kind }, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
      });
      planned.set(dayKey, `${+date} ${kind}`);
    }
  });
  return queue;
}

/** Runs once per tapped message, also when the tap is what started the app. */
export function useMessageTap(open: (dayKey: string, kind: MessageKind) => void) {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!response) return;
    const { dayKey, kind } = response.notification.request.content.data ?? {};
    const stamp = `${response.notification.request.identifier}-${response.notification.date}`;
    if (!isDayKey(dayKey) || handled.current === stamp) return;
    handled.current = stamp;
    Notifications.clearLastNotificationResponse();
    open(dayKey, kind === 'report' ? 'report' : 'fill');
  }, [response, open]);
}
