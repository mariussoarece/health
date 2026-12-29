import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import type { Option } from '../lib/schema';

/** Indigo for ink and structure, turmeric for what you picked, red only for what is out of range, periwinkle for areas on the body. */
export const C = {
  bg: '#EFF1F8', surface: '#FFFFFF', ink: '#1A2144', soft: '#5A6284', line: '#D5D9E8',
  indigo: '#27366F', wash: '#DEE3F3', turmeric: '#F2B632', red: '#C9302C', redWash: '#FBE9E7', area: '#7F8DCB',
};
export const F = { regular: 'AlegreyaSans_400Regular', medium: 'AlegreyaSans_500Medium', bold: 'AlegreyaSans_700Bold', heavy: 'AlegreyaSans_800ExtraBold' };

const sizes: Record<string, TextStyle> = {
  title: { fontFamily: F.heavy, fontSize: 34, lineHeight: 38, letterSpacing: -0.4 },
  heading: { fontFamily: F.bold, fontSize: 23, lineHeight: 28 },
  label: { fontFamily: F.bold, fontSize: 18, lineHeight: 23 },
  body: { fontFamily: F.regular, fontSize: 17, lineHeight: 24 },
  small: { fontFamily: F.regular, fontSize: 15, lineHeight: 20, color: C.soft },
};
export function T({ v = 'body', style, ...p }: TextProps & { v?: keyof typeof sizes }) {
  return <Text {...p} style={[{ color: C.ink }, sizes[v], style]} accessibilityRole={v === 'title' || v === 'heading' ? 'header' : p.accessibilityRole} />;
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.panel, style]}>{children}</View>;
}

export function Button({ label, onPress, quiet, danger, disabled }: { label: string; onPress: () => void; quiet?: boolean; danger?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, quiet && s.quiet, pressed && { opacity: 0.7 }, disabled && { opacity: 0.5 }]}>
      <T v="label" style={{ color: danger ? C.red : quiet ? C.indigo : '#fff', textAlign: 'center' }}>{label}</T>
    </Pressable>
  );
}

/** Tap to pick, tap again to clear. */
export function Chips({ options, value, onPick, onPage }: { options: Option[]; value?: string | string[]; onPage?: boolean; onPick: (id: string) => void }) {
  const many = Array.isArray(value);
  return (
    <View style={s.chips}>
      {options.map((x) => {
        const on = many ? value.includes(x.id) : value === x.id;
        return (
          <Pressable key={x.id} onPress={() => onPick(x.id)} accessibilityRole={many ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }}
            accessibilityLabel={x.label} style={({ pressed }) => [s.chip, onPage && { backgroundColor: C.surface }, on && s.chipOn, pressed && { opacity: 0.7 }]}>
            {x.swatch && <View style={[s.swatch, { backgroundColor: x.swatch }]} />}
            <T style={on && { fontFamily: F.bold }}>{x.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Switches between two or three views of a page; one is always on. */
export function Switcher({ options, value, onPick }: { options: Option[]; value: string; onPick: (id: string) => void }) {
  return (
    <View style={s.switcher} accessibilityRole="tablist">
      {options.map((x) => {
        const on = x.id === value;
        return (
          <Pressable key={x.id} accessibilityRole="tab" accessibilityLabel={x.label} accessibilityState={{ selected: on }} onPress={() => onPick(x.id)} style={[s.view, on && { backgroundColor: C.indigo }]}>
            <T style={{ fontFamily: F.bold, color: on ? '#fff' : C.indigo, textAlign: 'center' }}>{x.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Scale({ label, value, low, high, onPick }: { label: string; value?: number; low: string; high: string; onPick: (n: number) => void }) {
  return (
    <View>
      <View style={s.scale}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const on = value === n;
          return (
            <Pressable key={n} onPress={() => onPick(n)} accessibilityRole="radio" accessibilityState={{ checked: on }}
              accessibilityLabel={`${label} ${n} of 10`} hitSlop={{ top: 4, bottom: 4 }} style={[s.step, on && s.stepOn]}>
              <T style={{ fontFamily: on ? F.heavy : F.medium }}>{n}</T>
            </Pressable>
          );
        })}
      </View>
      <View style={s.ends}><T v="small">{low}</T><T v="small">{high}</T></View>
    </View>
  );
}

export function Stepper({ value, onMove, label }: { value: string; onMove: (minutes: number) => void; label: string }) {
  const step = (by: number, text: string, name: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={() => onMove(by)} hitSlop={4}
      style={({ pressed }) => [s.move, pressed && { opacity: 0.6 }]}><T v="label">{text}</T></Pressable>
  );
  return (
    <View style={s.stepper} accessibilityLabel={`${label}: ${value}`}>
      {step(-60, '−1 h', 'One hour earlier')}{step(-5, '−5', 'Five minutes earlier')}
      <T v="heading" style={{ minWidth: 68, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{value}</T>
      {step(5, '+5', 'Five minutes later')}{step(60, '+1 h', 'One hour later')}
    </View>
  );
}

export function FieldBlock({ label, children, first }: { label: string; children: ReactNode; first?: boolean }) {
  return <View style={[s.field, !first && s.divided]}><T v="label">{label}</T>{children}</View>;
}

export const s = StyleSheet.create({
  page: { padding: 18, paddingBottom: 48, gap: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  panel: { backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 16 },
  field: { paddingVertical: 16, gap: 11 },
  divided: { borderTopWidth: 1, borderTopColor: C.line },
  switcher: { flexDirection: 'row', backgroundColor: C.wash, borderRadius: 24, padding: 3 },
  view: { flexGrow: 1, minHeight: 42, paddingHorizontal: 14, borderRadius: 21, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: C.bg },
  chipOn: { backgroundColor: C.turmeric },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(26,33,68,.28)' },
  scale: { flexDirection: 'row', gap: 3 },
  step: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, borderRadius: 6 },
  stepOn: { backgroundColor: C.turmeric },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  button: { minHeight: 50, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25, backgroundColor: C.indigo, justifyContent: 'center' },
  quiet: { backgroundColor: C.wash },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  move: { minWidth: 48, height: 44, paddingHorizontal: 6, borderRadius: 8, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
});
