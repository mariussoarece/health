import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fromKey, relativeDay } from '../lib/dates';
import { useJournal, useToday } from '../lib/store';
import { Button, C, Chips, Panel, T, s } from './ui';

const FILTERS = [
  { id: 'all', label: 'All' }, { id: 'grateful', label: 'Grateful thoughts' }, { id: 'major', label: 'Major things' },
];

/** The second report: every Thoughts record with its time, across all days, newest first. */
export function Journal() {
  const all = useJournal(), today = useToday();
  const [filter, setFilter] = useState('all');
  const open = (key: string) => router.push({ pathname: '/section/[id]', params: { id: 'mental', day: key } });
  const grateful = filter !== 'major', major = filter !== 'grateful';
  const list = all
    .map((d) => ({ ...d, entries: d.entries.filter((e) => filter === 'all' || (grateful && e.grateful) || (major && e.major)) }))
    .filter((d) => d.entries.length);
  const title = (key: string) => {
    const year = fromKey(key).getFullYear();
    return relativeDay(key, today) + (year === fromKey(today).getFullYear() ? '' : ` ${year}`);
  };

  if (!all.length) return (
    <Panel style={{ paddingVertical: 20, gap: 14 }}>
      <T>Nothing saved yet. Your grateful thoughts and the major things that happened collect here, each with its time.</T>
      <Button label="Write today’s" onPress={() => open(today)} />
    </Panel>
  );
  return (
    <View style={{ gap: 18 }}>
      <Chips onPage options={FILTERS} value={filter} onPick={setFilter} />
      {list.length === 0 && <T>Nothing written here yet.</T>}
      {list.map((d) => (
        <Pressable key={d.key} accessibilityRole="button" accessibilityHint="Opens this day to edit" onPress={() => open(d.key)} style={({ pressed }) => ({ gap: 8, opacity: pressed ? 0.6 : 1 })}>
          <T v="heading">{title(d.key)}</T>
          <Panel>
            {d.entries.map((e, i) => (
              <View key={e.id} style={[{ paddingVertical: 14, gap: 10 }, i > 0 && s.divided]}>
                <T v="label" style={{ fontVariant: ['tabular-nums'] }}>{e.time ?? (d.key === today ? 'Not saved yet' : 'No time recorded')}</T>
                {grateful && e.grateful && <View><T v="small" style={{ color: C.indigo }}>Grateful thought</T><T>{e.grateful}</T></View>}
                {major && e.major && <View><T v="small" style={{ color: C.indigo }}>Major things</T><T>{e.major}</T></View>}
                {filter === 'all' && e.rest && <T v="small">{e.rest}</T>}
              </View>
            ))}
          </Panel>
        </Pressable>
      ))}
    </View>
  );
}
