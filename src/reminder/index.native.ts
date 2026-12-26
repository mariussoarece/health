import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { isDayKey } from '../lib/dates';
import type { Permission } from './index';
import { nextMessageDate } from './when';

const CHANNEL = 'daily-report';
const ID = 'daily-report';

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
      name: 'Daily report', importance: Notifications.AndroidImportance.HIGH,
    });
};
export const getPermission = async () => simplify(await Notifications.getPermissionsAsync());
export async function askPermission() {
  await prepare(); // Android 13+ only shows the question once a channel exists.
  return simplify(await Notifications.requestPermissionsAsync());
}

// Calls run one after another, so two quick edits cannot leave two messages behind.
let queue: Promise<void> = Promise.resolve();
export function planMessage(dayKey: string, hasSomething: boolean): Promise<void> {
  queue = queue.catch(() => {}).then(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID);
    const date = nextMessageDate(hasSomething, new Date());
    if (!date || (await getPermission()) !== 'granted') return;
    await prepare();
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      // Shown on the lock screen, so it carries no health details.
      content: { title: 'Your health report is ready', body: 'Tap to read today’s report.', data: { dayKey }, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  });
  return queue;
}

/** Runs once per tapped message, also when the tap is what started the app. */
export function useMessageTap(open: (dayKey: string) => void) {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!response) return;
    const dayKey = response.notification.request.content.data?.dayKey;
    const stamp = `${response.notification.request.identifier}-${response.notification.date}`;
    if (!isDayKey(dayKey) || handled.current === stamp) return;
    handled.current = stamp;
    Notifications.clearLastNotificationResponse();
    open(dayKey);
  }, [response, open]);
}
