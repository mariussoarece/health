import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { hourLabel } from '../lib/dates';
import { useDay, useToday, without } from '../lib/store';
import { C, Chips, F, T } from './ui';

const ROW = 56;
const MINUTES = [0, 15, 30, 45].map((m) => ({ id: String(m), label: `:${String(m).padStart(2, '0')}` }));

/** The day by hour on the left; tap a slot on the right and write what you ate. */
export function FoodLog({ day: key }: { day: string }) {
  const [day, update] = useDay(key);
  const isToday = useToday() === key;
  const [open, setOpen] = useState<number>();
  const [minute, setMinute] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const now = new Date().getHours();

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, (isToday ? now : 7) - 2) * ROW, animated: false }), 60);
    return () => clearTimeout(t);
  }, []);

  /** A slot without text is never stored, so leaving one empty leaves nothing behind. */
  const save = (h: number, text: string, m: number) => {
    setMinute(m);
    update((d) => ({ food: text.trim() ? { ...d.food, [h]: { text, minute: m } } : without(d.food, String(h)) }));
  };
  const edit = (h: number) => { setMinute(day.food[h]?.minute ?? 0); setOpen(h); };

  return (
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 320, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      {Array.from({ length: 24 }, (_, h) => {
        const entry = day.food[h], editing = open === h, current = isToday && h === now;
        return (
          <View key={h} style={s.row}>
            <View style={[s.hour, current && { backgroundColor: C.indigo }]}>
              <T v="label" style={{ fontVariant: ['tabular-nums'], color: current ? '#fff' : entry?.text ? C.ink : C.soft }}>{hourLabel(h)}</T>
            </View>
            {editing ? (
              <View style={[s.slot, s.editing]}>
                <TextInput autoFocus multiline value={entry?.text ?? ''} onChangeText={(text) => save(h, text, minute)}
                  accessibilityLabel={`Food at ${hourLabel(h)}`} placeholder="What did you eat or drink?" placeholderTextColor={C.soft} style={s.input} />
                <Chips options={MINUTES} value={String(minute)} onPick={(m) => save(h, entry?.text ?? '', Number(m))} />
                <View style={{ flexDirection: 'row', gap: 20 }}>
                  <Pressable accessibilityRole="button" onPress={() => setOpen(undefined)} hitSlop={10}><T v="label" style={{ color: C.indigo }}>Done</T></Pressable>
                  {!!entry?.text && (
                    <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { update((d) => ({ food: without(d.food, String(h)) })); setOpen(undefined); }}>
                      <T v="label" style={{ color: C.soft }}>Remove</T>
                    </Pressable>
                  )}
                </View>
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel={entry ? `${hourLabel(h, entry.minute)}, ${entry.text}. Edit` : `Add food at ${hourLabel(h)}`}
                onPress={() => edit(h)} style={({ pressed }) => [s.slot, entry?.text ? s.filled : null, pressed && { backgroundColor: C.wash }]}>
                {entry?.text ? <><T>{entry.text}</T>{entry.minute > 0 && <T v="small" style={{ color: C.ink }}>at {hourLabel(h, entry.minute)}</T>}</> : null}
              </Pressable>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: ROW, borderBottomWidth: 1, borderBottomColor: C.line },
  hour: { width: 78, paddingTop: 16, alignItems: 'center' },
  slot: { flex: 1, backgroundColor: C.surface, paddingHorizontal: 14, paddingVertical: 14, justifyContent: 'center' },
  filled: { borderLeftWidth: 5, borderLeftColor: C.turmeric },
  editing: { gap: 12, borderLeftWidth: 5, borderLeftColor: C.indigo },
  input: { fontFamily: F.regular, fontSize: 18, color: C.ink, minHeight: 60, textAlignVertical: 'top', padding: 0 },
});
