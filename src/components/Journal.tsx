import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fromKey, relativeDay } from '../lib/dates';
import { useJournal, useToday } from '../lib/store';
import { Button, C, Chips, Panel, T, s } from './ui';

const FILTERS = [
  { id: 'both', label: 'Both' }, { id: 'grateful', label: 'Grateful thoughts' }, { id: 'major', label: 'Major things' },
];

/** The second report: what you wrote, across all days, newest first. */
export function Journal() {
  const all = useJournal(), today = useToday();
  const [filter, setFilter] = useState('both');
  const open = (key: string) => router.push({ pathname: '/section/[id]', params: { id: 'mental', day: key } });
  const grateful = filter !== 'major', major = filter !== 'grateful';
  const list = all.filter((e) => (grateful && e.grateful) || (major && e.major));
  const title = (key: string) => {
    const year = fromKey(key).getFullYear();
    return relativeDay(key, today) + (year === fromKey(today).getFullYear() ? '' : ` ${year}`);
  };

  if (!all.length) return (
    <Panel style={{ paddingVertical: 20, gap: 14 }}>
      <T>Nothing written yet. Your grateful thoughts and the major things that happened collect here, day by day.</T>
      <Button label="Write today’s" onPress={() => open(today)} />
    </Panel>
  );
  return (
    <View style={{ gap: 18 }}>
      <Chips onPage options={FILTERS} value={filter} onPick={setFilter} />
      {list.length === 0 && <T>Nothing written here yet.</T>}
      {list.map((e) => (
        <Pressable key={e.key} accessibilityRole="button" accessibilityHint="Opens this day to edit" onPress={() => open(e.key)} style={({ pressed }) => ({ gap: 8, opacity: pressed ? 0.6 : 1 })}>
          <T v="heading">{title(e.key)}</T>
          <Panel>
            {grateful && e.grateful && (
              <View style={{ paddingVertical: 14, gap: 3 }}>
                <T v="small" style={{ color: C.indigo }}>Grateful thought</T><T>{e.grateful}</T>
              </View>
            )}
            {major && e.major && (
              <View style={[{ paddingVertical: 14, gap: 3 }, grateful && !!e.grateful && s.divided]}>
                <T v="small" style={{ color: C.indigo }}>Major things</T><T>{e.major}</T>
              </View>
            )}
          </Panel>
        </Pressable>
      ))}
    </View>
  );
}
