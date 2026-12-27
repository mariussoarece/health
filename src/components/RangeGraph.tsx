import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { shift, shortDate } from '../lib/dates';
import { measureOf, type Measure } from '../lib/report';
import { wholeDay } from '../lib/records';
import { getDay, useSettings } from '../lib/store';
import { C, T } from './ui';

const DAYS = 14;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const num = (m: { decimals: number }, x: number) => x.toFixed(m.decimals);

/** One graph for every number of the day. Each row has its own scale; the shaded part is the typical range. */
export function RangeGraph({ measures, day }: { measures: Measure[]; day: string }) {
  const [w, setW] = useState(0), [open, setOpen] = useState<string>();
  const size = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  return (
    <View onLayout={size}>
      {w > 0 && measures.map((m, i) => {
        const x = (v: number) => 7 + clamp((v - m.min) / (m.max - m.min)) * (w - 14);
        const out = m.state === 'low' || m.state === 'high', ranged = m.state !== 'none';
        return (
          <View key={m.id} style={i > 0 && s.divided}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === m.id }} onPress={() => setOpen(open === m.id ? undefined : m.id)}
              accessibilityLabel={`${m.label} ${num(m, m.value)} ${m.unit}${out ? `, ${m.state === 'low' ? 'below' : 'above'} typical` : ''}. Show the last ${DAYS} days`} style={{ paddingVertical: 13 }}>
              <View style={s.head}>
                <T style={{ flex: 1 }}>{m.label}</T>
                {out && <T v="small" style={{ color: C.red }}>{m.state === 'low' ? 'Below typical' : 'Above typical'}</T>}
                <T v="label">{num(m, m.value)}{m.unit === '/10' ? '' : ' '}<T v="small">{m.unit}</T></T>
              </View>
              <Svg width={w} height={18}>
                <Rect x={0} y={6} width={w} height={6} rx={3} fill={C.bg} />
                {ranged && <Rect x={x(m.low ?? m.min) - (m.low === undefined ? 7 : 0)} y={6} height={6} rx={3} fill="#A9B5DC"
                  width={x(m.high ?? m.max) - x(m.low ?? m.min) + (m.low === undefined ? 7 : 0)} />}
                <Circle cx={x(m.value)} cy={9} r={6} fill={out ? C.red : C.indigo} stroke={C.surface} strokeWidth={2} />
              </Svg>
            </Pressable>
            {open === m.id && <Trend m={m} day={day} w={w} />}
          </View>
        );
      })}
    </View>
  );
}

const H = 130, TOP = 12, BOTTOM = 10, LEFT = 40;
function Trend({ m, day, w }: { m: Measure; day: string; w: number }) {
  const settings = useSettings();
  const points = useMemo(() => Array.from({ length: DAYS }, (_, i) => {
    const key = shift(day, i - DAYS + 1);
    return { key, i, value: measureOf(wholeDay(getDay(key)), m.id, settings)?.value };
  }).filter((p): p is { key: string; i: number; value: number } => p.value !== undefined), [day, m, settings]);
  const [picked, setPicked] = useState<string>();
  if (points.length < 2) return <T v="small" style={{ paddingBottom: 14 }}>Log this on another day to see how it moves.</T>;

  const all = [...points.map((p) => p.value), ...(m.low !== undefined ? [m.low] : []), ...(m.high !== undefined ? [m.high] : [])];
  const pad = (Math.max(...all) - Math.min(...all)) * 0.12 || 1;
  const lo = m.unit === '/10' ? 1 : Math.min(...all) - pad, hi = m.unit === '/10' ? 10 : Math.max(...all) + pad;
  const x = (i: number) => LEFT + (i / (DAYS - 1)) * (w - LEFT - 8);
  const y = (v: number) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - BOTTOM);
  const p = points.find((q) => q.key === picked) ?? points[points.length - 1];
  const ticks = m.unit === '/10' ? [1, 10] : [m.low, m.high].filter((t) => t !== undefined);
  const nearest = (px: number) => points.reduce((a, b) => (Math.abs(x(b.i) - px) < Math.abs(x(a.i) - px) ? b : a)).key;
  return (
    <View style={{ paddingBottom: 14 }}>
      <T v="small">{shortDate(p.key)}: <T v="label">{num(m, p.value)} {m.unit}</T></T>
      <View>
        <Svg width={w} height={H}>
          {m.state !== 'none' && <Rect x={LEFT} width={w - LEFT} y={y(m.high ?? hi)} height={y(m.low ?? lo) - y(m.high ?? hi)} fill={C.wash} />}
          {ticks.map((t) => <Line key={t} x1={LEFT} x2={w} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth={1} />)}
          <Line x1={x(p.i)} x2={x(p.i)} y1={TOP} y2={H - BOTTOM} stroke={C.soft} strokeWidth={1} />
          <Path d={points.map((q, i) => `${i ? 'L' : 'M'}${x(q.i)} ${y(q.value)}`).join('')} stroke={C.indigo} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          {points.map((q) => <Circle key={q.key} cx={x(q.i)} cy={y(q.value)} r={q === p ? 6 : 4.5} fill={C.indigo} stroke={C.surface} strokeWidth={2} />)}
        </Svg>
        {ticks.map((t) => <T key={t} v="small" style={{ position: 'absolute', left: 0, top: y(t) - 10, fontVariant: ['tabular-nums'] }}>{num(m, t)}</T>)}
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={(e) => setPicked(nearest(e.nativeEvent.locationX))} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: LEFT - 8 }}>
        <T v="small">{shortDate(shift(day, 1 - DAYS))}</T><T v="small">{shortDate(day)}</T>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  divided: { borderTopWidth: 1, borderTopColor: C.line },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 5 },
});
