import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { hourLabel } from '../lib/dates';
import { C, F, T } from './ui';

const ITEM = 42, SIDE = 2; // Rows shown above and below the picked one.
const two = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, h) => h), QUARTERS = [0, 15, 30, 45];

/** One column that you scroll up and down. The row that stops in the middle is picked. */
function Wheel({ values, start, name, onPick }: { values: number[]; start: number; name: string; onPick: (v: number) => void }) {
  const [index, setIndex] = useState(start);
  const list = useRef<ScrollViewInstance>(null), picked = useRef(start), at = useRef(start), pick = useRef(onPick);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  pick.current = onPick;

  const settle = () => {
    clearTimeout(timer.current); timer.current = undefined;
    if (at.current !== picked.current) { picked.current = at.current; pick.current(values[at.current]); }
  };
  const goTo = (i: number, animated = true) => list.current?.scrollTo({ y: i * ITEM, animated });
  const move = (by: number) => goTo(Math.max(0, Math.min(values.length - 1, at.current + by)));
  useEffect(() => {
    goTo(start, false);
    return () => { if (timer.current) settle(); }; // Closed while still turning: keep where it was.
  }, []);

  return (
    <ScrollView ref={list} style={{ flex: 1, height: ITEM * (2 * SIDE + 1) }} contentContainerStyle={{ paddingVertical: ITEM * SIDE }} contentOffset={{ x: 0, y: start * ITEM }}
      showsVerticalScrollIndicator={false} nestedScrollEnabled snapToInterval={ITEM} decelerationRate="fast" scrollEventThrottle={16}
      accessible accessibilityRole="adjustable" accessibilityLabel={name} accessibilityValue={{ text: two(values[index]) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onScroll={(e) => {
        const y = e.nativeEvent.contentOffset.y, i = Math.max(0, Math.min(values.length - 1, Math.round(y / ITEM)));
        if (i !== at.current) { at.current = i; setIndex(i); }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          settle();
          // Phones stop on a row by themselves; the browser needs a nudge.
          if (Platform.OS === 'web' && Math.abs(y - i * ITEM) > 1) goTo(i);
        }, 120);
      }}>
      {values.map((v, i) => (
        <Pressable key={v} onPress={() => goTo(i)} style={{ height: ITEM, alignItems: 'center', justifyContent: 'center' }}>
          <T style={[s.number, i === index ? { fontFamily: F.heavy, fontSize: 27 } : { color: C.soft, opacity: Math.abs(i - index) > 1 ? 0.45 : 0.8 }]}>{two(v)}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Shows the time. Tap it to turn the hour and minute wheels; until you do, the exact time stays. */
export function TimeWheel({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const [open, setOpen] = useState(false);
  const [h, m] = value.split(':').map(Number);
  const now = useRef({ h, quarter: 0 });
  const toggle = () => { now.current = { h, quarter: Math.floor(m / 15) * 15 }; setOpen(!open); };
  const set = (part: Partial<{ h: number; quarter: number }>) => {
    now.current = { ...now.current, ...part };
    onChange(hourLabel(now.current.h, now.current.quarter));
  };
  return (
    <View style={{ gap: 10 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Time ${value}. ${open ? 'Close the wheel' : 'Change'}`} accessibilityState={{ expanded: open }} onPress={toggle} style={({ pressed }) => [s.time, pressed && { opacity: 0.6 }]}>
        <T v="label" style={{ flex: 1 }}>Time</T>
        <T v="heading" style={{ fontVariant: ['tabular-nums'] }}>{value}</T>
        <T v="small" style={{ color: C.indigo }}>{open ? 'Done' : 'Change'}</T>
      </Pressable>
      {open && (
        <View style={s.wheels}>
          <View pointerEvents="none" style={s.band} />
          <Wheel values={HOURS} start={h} name="Hour" onPick={(v) => set({ h: v })} />
          <T style={[s.number, { fontFamily: F.heavy, fontSize: 27 }]}>:</T>
          <Wheel values={QUARTERS} start={Math.floor(m / 15)} name="Minutes" onPick={(v) => set({ quarter: v })} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  time: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 50, paddingHorizontal: 14, borderRadius: 8, backgroundColor: C.bg },
  wheels: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', width: 230 },
  band: { position: 'absolute', left: 0, right: 0, top: ITEM * SIDE, height: ITEM, borderRadius: 8, backgroundColor: C.turmeric },
  number: { fontSize: 22, lineHeight: ITEM, fontVariant: ['tabular-nums'] },
});
