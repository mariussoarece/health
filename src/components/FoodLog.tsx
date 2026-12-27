import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hourLabel } from '../lib/dates';
import { AMOUNTS, DRINKS, drinkLabel, drinkTotals, volume } from '../lib/drinks';
import { newId, useDay, useToday, without } from '../lib/store';
import { NumberInput } from './Sections';
import { Button, C, Chips, F, T } from './ui';

const ROW = 58, HOUR = 62;
const MINUTES = [0, 15, 30, 45].map((m) => ({ id: String(m), label: `:${String(m).padStart(2, '0')}` }));

/** The day by hour: food on the left, drinks on the right. Tap a slot to fill it in. */
export function FoodLog({ day: key }: { day: string }) {
  const [day, update] = useDay(key);
  const isToday = useToday() === key;
  const [open, setOpen] = useState<{ h: number; side: 'food' | 'drink' }>();
  const [minute, setMinute] = useState(0), [kind, setKind] = useState('water'), [ml, setMl] = useState<number>(), [round, setRound] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const { bottom } = useSafeAreaInsets();
  const now = new Date().getHours(), totals = drinkTotals(day);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, (isToday ? now : 7) - 2) * ROW, animated: false }), 60);
    return () => clearTimeout(t);
  }, []);

  /** A slot without text is never stored, so leaving one empty leaves nothing behind. */
  const save = (h: number, text: string, m: number) => {
    setMinute(m);
    update((d) => ({ food: text.trim() ? { ...d.food, [h]: { text, minute: m } } : without(d.food, String(h)) }));
  };
  const edit = (h: number, side: 'food' | 'drink') => { setMinute(day.food[h]?.minute ?? 0); setKind('water'); setMl(undefined); setOpen({ h, side }); };
  const drink = (h: number, amount: number) => {
    update((d) => ({ drinks: [...d.drinks, { id: newId(), hour: h, kind, ml: amount }] }));
    setMl(undefined); setRound((n) => n + 1);
  };
  const done = <Pressable accessibilityRole="button" onPress={() => setOpen(undefined)} hitSlop={10}><T v="label" style={{ color: C.indigo }}>Done</T></Pressable>;

  return (
    <View style={{ flex: 1 }}>
      <View style={[s.wide, { flexDirection: 'row', paddingLeft: HOUR, paddingVertical: 8 }]}>
        <T v="label" style={s.head}>Food</T><T v="label" style={s.head}>Hydration</T>
      </View>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={[s.wide, { paddingBottom: 200 }]}>
        {Array.from({ length: 24 }, (_, h) => {
          const entry = day.food[h], drinks = day.drinks.filter((d) => d.hour === h), current = isToday && h === now;
          const side = open?.h === h ? open.side : undefined;
          return (
            <View key={h} style={s.row}>
              <View style={{ flexDirection: 'row', minHeight: ROW }}>
                <View style={[s.hour, current && { backgroundColor: C.indigo }]}>
                  <T v="label" style={{ fontVariant: ['tabular-nums'], color: current ? '#fff' : entry || drinks.length ? C.ink : C.soft }}>{hourLabel(h)}</T>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={entry ? `${hourLabel(h, entry.minute)}, ${entry.text}. Edit` : `Add food at ${hourLabel(h)}`}
                  onPress={() => edit(h, 'food')} style={({ pressed }) => [s.slot, entry && s.food, (pressed || side === 'food') && { backgroundColor: C.wash }]}>
                  {entry && <><T numberOfLines={side === 'food' ? 1 : undefined}>{entry.text}</T>{entry.minute > 0 && <T v="small" style={{ color: C.ink }}>at {hourLabel(h, entry.minute)}</T>}</>}
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`${drinks.map((d) => `${drinkLabel(d)} ${d.ml} ml`).join(', ')}${drinks.length ? '. Edit' : 'Add a drink'} at ${hourLabel(h)}`}
                  onPress={() => edit(h, 'drink')} style={({ pressed }) => [s.slot, s.right, drinks.length > 0 && s.drink, (pressed || side === 'drink') && { backgroundColor: C.wash }]}>
                  {drinks.map((d) => <T key={d.id}>{drinkLabel(d)} {d.ml} ml</T>)}
                </Pressable>
              </View>
              {side === 'food' && (
                <View style={s.editor}>
                  <TextInput autoFocus multiline value={entry?.text ?? ''} onChangeText={(text) => save(h, text, minute)}
                    accessibilityLabel={`Food at ${hourLabel(h)}`} placeholder="What did you eat?" placeholderTextColor={C.soft} style={s.input} />
                  <Chips options={MINUTES} value={String(minute)} onPick={(m) => save(h, entry?.text ?? '', Number(m))} />
                  <View style={{ flexDirection: 'row', gap: 20 }}>
                    {done}
                    {entry && <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { update((d) => ({ food: without(d.food, String(h)) })); setOpen(undefined); }}><T v="label" style={{ color: C.soft }}>Remove</T></Pressable>}
                  </View>
                </View>
              )}
              {side === 'drink' && (
                <View style={s.editor}>
                  {drinks.map((d) => (
                    <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <T style={{ flex: 1 }}>{drinkLabel(d)} {d.ml} ml</T>
                      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${drinkLabel(d)} ${d.ml} ml`} hitSlop={10} onPress={() => update((x) => ({ drinks: x.drinks.filter((y) => y.id !== d.id) }))}>
                        <T v="label" style={{ color: C.soft }}>Remove</T>
                      </Pressable>
                    </View>
                  ))}
                  <T v="label">What did you drink?</T>
                  <Chips options={DRINKS} value={kind} onPick={setKind} />
                  <T v="label">Tap an amount to add it</T>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {AMOUNTS.map((a) => (
                      <Pressable key={a} accessibilityRole="button" accessibilityLabel={`Add ${a} ml`} onPress={() => drink(h, a)} style={({ pressed }) => [s.amount, pressed && { opacity: 0.6 }]}>
                        <T v="label" style={{ color: C.indigo }}>{a} ml</T>
                      </Pressable>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <T>Another amount</T>
                    <NumberInput key={round} label="Another amount, ml" accept={[1, 3000]} value={ml} onSave={setMl} />
                    <T v="small">ml</T>
                    <Button quiet label="Add" disabled={!ml} onPress={() => { if (ml) drink(h, ml); }} />
                  </View>
                  {done}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
      <View style={{ backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, paddingBottom: 10 + bottom }}>
        <View style={[s.wide, { flexDirection: 'row', paddingHorizontal: 18, gap: 16 }]}>
          <View style={{ flex: 1 }}><T v="small">Water</T><T v="heading">{volume(totals.water)}</T></View>
          <View style={{ flex: 1.4 }}><T v="small">Coffee, tea, juice, soda, alcohol</T><T v="heading">{volume(totals.other)}</T></View>
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  wide: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  head: { flex: 1, paddingLeft: 12 },
  row: { borderBottomWidth: 1, borderBottomColor: C.line },
  hour: { width: HOUR, paddingTop: 17, alignItems: 'center' },
  slot: { flex: 1, backgroundColor: C.surface, paddingHorizontal: 10, paddingVertical: 12, justifyContent: 'center' },
  right: { borderLeftWidth: 1, borderLeftColor: C.line },
  food: { borderLeftWidth: 5, borderLeftColor: C.turmeric },
  drink: { borderLeftWidth: 5, borderLeftColor: '#2C6FD1' },
  editor: { backgroundColor: C.surface, padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: C.line },
  input: { fontFamily: F.regular, fontSize: 18, color: C.ink, minHeight: 60, textAlignVertical: 'top', padding: 0 },
  amount: { minHeight: 44, paddingHorizontal: 14, borderRadius: 8, backgroundColor: C.wash, justifyContent: 'center' },
});
