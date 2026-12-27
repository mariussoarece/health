import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { fromKey, shift } from '../lib/dates';
import { volume } from '../lib/drinks';
import { DAYS, type Trend, type drinkTrend } from '../lib/trend';
import { C, T } from './ui';

const LABEL = 118, ROW = 46, PAD = 9;
const WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const dayNames = (last: string) => Array.from({ length: DAYS }, (_, i) => fromKey(shift(last, i - DAYS + 1))).map((d) => ({ name: WEEK[d.getDay()], date: d.getDate() }));

/** Joins neighbouring days only: a day without a value leaves a gap. */
const path = (points: ([number, number] | undefined)[]) =>
  points.map((p, i) => (p ? `${points[i - 1] ? 'L' : 'M'}${p[0]} ${p[1]}` : '')).join('');

/** One small line per parameter, all under the same 7 days. Low is fine, high is not. */
export function WeekGraph({ trends, last }: { trends: Trend[]; last: string }) {
  const [w, setW] = useState(0), [open, setOpen] = useState<string>();
  const names = dayNames(last), plot = w - LABEL, x = (i: number) => ((i + 0.5) / DAYS) * plot, y = (v: number) => PAD + (1 - v) * (ROW - 2 * PAD);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (<>
        <View style={{ flexDirection: 'row', paddingLeft: LABEL, paddingTop: 12 }}>
          {names.map((n, i) => <View key={i} style={s.day}><T v="small">{n.name}</T><T v="small" style={i === DAYS - 1 && { color: C.ink }}>{n.date}</T></View>)}
        </View>
        {trends.map((t, r) => {
          const shown = open === t.id;
          return (
            <View key={t.id}>
              {t.group !== trends[r - 1]?.group && <T v="small" style={{ color: C.indigo, marginTop: 14, marginBottom: 2 }}>{t.group}</T>}
              <Pressable onPress={() => setOpen(shown ? undefined : t.id)} accessibilityRole="button" accessibilityState={{ expanded: shown }} style={s.line}
                accessibilityLabel={`${t.label}, last 7 days: ${t.points.map((p, i) => `${names[i].name} ${p?.text ?? 'nothing'}`).join(', ')}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <T style={{ width: LABEL, paddingRight: 8, fontSize: 16, lineHeight: 19 }}>{t.label}</T>
                  <Svg width={plot} height={ROW}>
                    <Line x1={0} x2={plot} y1={y(0)} y2={y(0)} stroke={C.line} strokeWidth={1} />
                    <Path d={path(t.points.map((p, i) => p && [x(i), y(p.score)]))} stroke={C.indigo} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none" />
                    {t.points.map((p, i) => p && <Circle key={i} cx={x(i)} cy={y(p.score)} r={5} fill={p.out ? C.red : C.indigo} stroke={C.surface} strokeWidth={1.5} />)}
                  </Svg>
                </View>
                {shown && (
                  <View style={{ flexDirection: 'row', paddingBottom: 10 }}>
                    {t.points.map((p, i) => (
                      <View key={i} style={s.day}>
                        <T v="small" style={s.tiny}>{names[i].name}</T>
                        <T v="small" style={[s.tiny, { color: p && p.out ? C.red : C.ink, textAlign: 'center' }]}>{p?.text ?? '–'}</T>
                      </View>
                    ))}
                  </View>
                )}
              </Pressable>
            </View>
          );
        })}
      </>)}
    </View>
  );
}

export const WATER = '#2C6FD1', OTHER = '#B8730A';
const H = 170, TOP = 12, LEFT = 46;
/** The two daily totals, water and everything else, on one scale in liters. */
export function DrinkGraph({ data, last }: { data: ReturnType<typeof drinkTrend>; last: string }) {
  const [w, setW] = useState(0), [picked, setPicked] = useState<number>();
  const names = dayNames(last), plot = w - LEFT;
  const most = Math.max(500, ...data.flatMap((d) => (d.totals ? [d.totals.water, d.totals.other] : [])));
  const step = [250, 500, 1000, 2000, 5000].find((n) => most / n <= 4) ?? 10000, top = Math.ceil(most / step) * step;
  const x = (i: number) => LEFT + ((i + 0.5) / DAYS) * plot, y = (ml: number) => TOP + (1 - ml / top) * (H - 2 * TOP);
  const newest = data.reduce((n, d, i) => (d.totals ? i : n), -1), at = picked ?? newest, shown = data[at]?.totals;
  const lines = [{ id: 'water', name: 'Water', color: WATER }, { id: 'other', name: 'Other drinks', color: OTHER }] as const;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ paddingVertical: 14 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4, marginBottom: 4 }}>
        {lines.map((l) => (
          <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <View style={{ width: 16, height: 4, borderRadius: 2, backgroundColor: l.color }} />
            <T>{l.name} <T v="label">{shown ? volume(shown[l.id]) : '–'}</T></T>
          </View>
        ))}
        <T v="small" style={{ alignSelf: 'center' }}>on {names[at].name} {names[at].date}</T>
      </View>
      {w > 0 && (
        <View>
          <Svg width={w} height={H}>
            {Array.from({ length: top / step + 1 }, (_, i) => <Line key={i} x1={LEFT} x2={w} y1={y(i * step)} y2={y(i * step)} stroke={C.line} strokeWidth={1} />)}
            <Line x1={x(at)} x2={x(at)} y1={TOP} y2={H - TOP} stroke={C.soft} strokeWidth={1} />
            {lines.map((l) => <Path key={l.id} d={path(data.map((d, i) => d.totals && [x(i), y(d.totals[l.id])]))} stroke={l.color} strokeWidth={2} strokeLinejoin="round" fill="none" />)}
            {lines.map((l) => data.map((d, i) => d.totals && <Circle key={l.id + i} cx={x(i)} cy={y(d.totals[l.id])} r={5} fill={l.color} stroke={C.surface} strokeWidth={2} />))}
          </Svg>
          {Array.from({ length: top / step + 1 }, (_, i) => <T key={i} v="small" style={{ position: 'absolute', left: 0, top: y(i * step) - 10 }}>{i === 0 ? '0' : `${(i * step) / 1000} L`}</T>)}
          <View style={{ position: 'absolute', left: LEFT, right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
            {data.map((d, i) => <Pressable key={d.key} style={{ flex: 1 }} onPress={() => setPicked(i)} accessibilityRole="button"
              accessibilityLabel={`${names[i].name} ${names[i].date}: ${d.totals ? `water ${volume(d.totals.water)}, other drinks ${volume(d.totals.other)}` : 'no drinks logged'}`} />)}
          </View>
        </View>
      )}
      <View style={{ flexDirection: 'row', paddingLeft: LEFT }}>
        {names.map((n, i) => <View key={i} style={s.day}><T v="small">{n.name}</T><T v="small">{n.date}</T></View>)}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  day: { flex: 1, alignItems: 'center' },
  line: { borderBottomWidth: 1, borderBottomColor: C.bg },
  tiny: { fontSize: 13, lineHeight: 16 },
});
