import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DayPicker } from '../../components/DayPicker';
import { Button, C, Panel, T, s } from '../../components/ui';
import { isDayKey } from '../../lib/dates';
import { recordsOf, wholeDay } from '../../lib/records';
import { SECTIONS, hasEntries, progress } from '../../lib/schema';
import { refresh, useDay, useSaveFailed, useSettings, useToday } from '../../lib/store';
import { askPermission, getPermission, type Permission } from '../../reminder';

export default function Log() {
  const today = useToday();
  const [picked, setPicked] = useState<string>();
  const params = useLocalSearchParams<{ day?: string }>();
  // A tapped message opens the day it was about, even the morning after.
  useEffect(() => { if (isDayKey(params.day)) setPicked(params.day === today ? undefined : params.day); }, [params.day]);
  const key = picked ?? today;
  const [raw] = useDay(key);
  const day = wholeDay(raw);
  const { messageOn } = useSettings();
  const failed = useSaveFailed();
  const [permission, setPermission] = useState<Permission>();
  useEffect(() => { getPermission().then(setPermission, () => {}); }, []);
  const some = hasEntries(day);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page}>
        <DayPicker day={key} today={today} onChange={(k) => { setPicked(k === today ? undefined : k); router.setParams({ day: k }); }} />
        {failed && <Panel style={{ paddingVertical: 14, backgroundColor: C.redWash }}><T>Your last change could not be saved. Free some space on the phone, then change it again.</T></Panel>}
        <Panel>
          {SECTIONS.map((x, i) => {
            const p = progress(day, x.id), times = recordsOf(raw, x.id).map((r) => r.time);
            return (
              <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/section/[id]', params: { id: x.id, day: key } })}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 }, i > 0 && s.divided, pressed && { opacity: 0.6 }]}>
                <View style={{ flex: 1 }}>
                  <T v="heading">{x.title}</T>
                  <T v="small" style={p.done > 0 && { color: C.ink }}>{p.text || x.hint}{times.length > 0 && `, saved at ${times.join(', ')}`}</T>
                </View>
                {p.done > 0 && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.turmeric }} />}
                <Ionicons name="chevron-forward" size={20} color={C.soft} />
              </Pressable>
            );
          })}
        </Panel>
        {messageOn && permission === 'undetermined' && (
          <Panel style={{ paddingVertical: 16, gap: 12 }}>
            <T>Fill in what you can during the day. At 21:00 a message brings your report, or reminds you if the day is still empty.</T>
            <Button label="Allow the 21:00 message" onPress={async () => { setPermission(await askPermission()); refresh(); }} />
          </Panel>
        )}
        <Button quiet disabled={!some} label={some ? 'See the report so far' : 'Log something to get a report'} onPress={() => router.navigate({ pathname: '/report', params: { day: key, view: 'health' } })} />
      </ScrollView>
    </SafeAreaView>
  );
}
