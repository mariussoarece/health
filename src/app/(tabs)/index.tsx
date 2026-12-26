import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DayPicker } from '../../components/DayPicker';
import { Button, C, Panel, T, s } from '../../components/ui';
import { SECTIONS, hasEntries, progress } from '../../lib/schema';
import { refresh, useDay, useSaveFailed, useSettings, useToday } from '../../lib/store';
import { askPermission, getPermission, type Permission } from '../../reminder';

export default function Log() {
  const today = useToday();
  const [picked, setPicked] = useState<string>();
  const key = picked ?? today;
  const [day] = useDay(key);
  const { messageOn } = useSettings();
  const failed = useSaveFailed();
  const [permission, setPermission] = useState<Permission>();
  useEffect(() => { getPermission().then(setPermission, () => {}); }, []);
  const some = hasEntries(day);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page}>
        <DayPicker day={key} today={today} onChange={(k) => setPicked(k === today ? undefined : k)} />
        {failed && <Panel style={{ paddingVertical: 14, backgroundColor: C.redWash }}><T>Your last change could not be saved. Free some space on the phone, then change it again.</T></Panel>}
        <Panel>
          {SECTIONS.map((x, i) => {
            const p = progress(day, x.id);
            return (
              <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/section/[id]', params: { id: x.id, day: key } })}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 }, i > 0 && s.divided, pressed && { opacity: 0.6 }]}>
                <View style={{ flex: 1 }}>
                  <T v="heading">{x.title}</T>
                  <T v="small" style={p.done > 0 && { color: C.ink }}>{p.text || x.hint}</T>
                </View>
                {p.done > 0 && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.turmeric }} />}
                <Ionicons name="chevron-forward" size={20} color={C.soft} />
              </Pressable>
            );
          })}
        </Panel>
        {messageOn && permission === 'undetermined' && (
          <Panel style={{ paddingVertical: 16, gap: 12 }}>
            <T>Fill in what you can during the day. At 21:00 a message tells you the report is ready.</T>
            <Button label="Allow the 21:00 message" onPress={async () => { setPermission(await askPermission()); refresh(); }} />
          </Panel>
        )}
        <Button quiet disabled={!some} label={some ? 'See the report so far' : 'Log something to get a report'} onPress={() => router.navigate({ pathname: '/report', params: { day: key } })} />
      </ScrollView>
    </SafeAreaView>
  );
}
