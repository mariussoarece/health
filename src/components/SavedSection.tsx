import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clock, moveClock } from '../lib/dates';
import { answersOf, asDay, describe, editRecord, hasAnswers, recordsOf, saveSection } from '../lib/records';
import { newId, useDay } from '../lib/store';
import type { Day, SavedRecord, SectionId } from '../lib/types';
import { Button, C, Panel, Stepper, T, s } from './ui';

type Form = (p: { day: Day; update: (c: (d: Day) => Partial<Day>) => void }) => ReactNode;

/** A section you can save many times a day. Each save keeps its time, empties the form and goes back to the log. */
export function SavedSection({ id, day: key, form }: { id: SectionId; day: string; form: Form }) {
  const [day, update] = useDay(key);
  const [editing, setEditing] = useState<string>(), [round, setRound] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const { bottom } = useSafeAreaInsets();
  const saved = recordsOf(day, id), record = saved.find((r) => r.id === editing);
  const ready = hasAnswers(answersOf(day, id));

  /** A new round gives the form a clean start. */
  const go = (next?: string) => {
    Keyboard.dismiss(); setEditing(next); setRound((n) => n + 1);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const change = (r: SavedRecord, c: (old: SavedRecord) => Partial<SavedRecord>) =>
    update((d) => ({ records: d.records.map((x) => (x.id === r.id ? { ...x, ...c(x) } : x)) }));
  const remove = (r: SavedRecord) => { update((d) => ({ records: d.records.filter((x) => x.id !== r.id) })); go(); };
  const leave = () => { Keyboard.dismiss(); if (router.canGoBack()) router.back(); else router.replace('/'); };
  const done = (r: SavedRecord) => { if (hasAnswers(r.values)) leave(); else remove(r); };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroll} contentContainerStyle={s.page} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {record ? (
          <Panel style={{ paddingVertical: 16, gap: 12 }}>
            <T v="label">Editing a saved record</T>
            <Stepper label="Time" value={record.time} onMove={(m) => change(record, (r) => ({ time: moveClock(r.time, m) }))} />
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => remove(record)}><T v="label" style={{ color: C.red }}>Remove this record</T></Pressable>
          </Panel>
        ) : saved.length > 0 && (
          <Panel>
            {saved.map((r, i) => (
              <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`Edit the record from ${r.time}`} onPress={() => go(r.id)}
                style={({ pressed }) => [{ flexDirection: 'row', gap: 12, paddingVertical: 13 }, i > 0 && s.divided, pressed && { opacity: 0.6 }]}>
                <T v="label" style={{ width: 48, fontVariant: ['tabular-nums'] }}>{r.time}</T>
                <T v="small" numberOfLines={2} style={{ flex: 1, color: C.ink }}>{[...Object.values(r.values.notes ?? {}), describe(r.values)].filter(Boolean).join(', ')}</T>
                <T v="small" style={{ color: C.indigo }}>Edit</T>
              </Pressable>
            ))}
          </Panel>
        )}
        <View key={`${editing ?? 'new'}-${round}`} style={{ gap: 16 }}>
          {record
            ? form({ day: asDay(record), update: (c) => change(record, (r) => editRecord(r, c)) })
            : form({ day, update })}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 10 + bottom, backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line }}>
        <View style={{ width: '100%', maxWidth: 604, alignSelf: 'center' }}>
          {record
            ? <Button label="Done" onPress={() => done(record)} />
            : <Button label="Save" disabled={!ready} onPress={() => { update((d) => saveSection(d, id, newId(), clock(new Date()))); leave(); }} />}
        </View>
      </View>
    </View>
  );
}
