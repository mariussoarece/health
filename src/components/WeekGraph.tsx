import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { fromKey, shift } from '../lib/dates';
import { volume } from '../lib/drinks';
import { LIMITS } from '../lib/stool';
import { DAYS, STOOL_TOP, type Trend, type drinkTrend } from '../lib/trend';
import { C, F, T } from './ui';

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
        {trends.map((t) => {
          const shown = open === t.id;
          return (
            <View key={t.id}>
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

const BLUE = '#2a78d6', ORANGE = '#eb6834', GREEN = '#179a6a', PURPLE = '#4a3aa7';
const COLORS = [BLUE, ORANGE, GREEN, PURPLE];
const LEFT = 52;

/** Each line also has its own marker, so color is never the only way to tell them apart. */
function Mark({ shape, x, y, color }: { shape: number; x: number; y: number; color: string }) {
  const p = { fill: color, stroke: C.surface, strokeWidth: 1.5 };
  if (shape === 0) return <Circle cx={x} cy={y} r={5.5} {...p} />;
  const d = shape === 1 ? 'M-5-5H5V5H-5Z' : shape === 2 ? 'M0-6.5L6 4.5H-6Z' : 'M0-7L6 0L0 7L-6 0Z';
  return <Path d={d} transform={`translate(${x} ${y})`} {...p} />;
}
const Key = ({ shape, color }: { shape: number; color: string }) => (
  <Svg width={24} height={16}><Line x1={0} x2={24} y1={8} y2={8} stroke={color} strokeWidth={2} /><Mark shape={shape} x={12} y={8} color={color} /></Svg>
);
/** One wide tap target per day. */
const DayTaps = ({ names, label, onPick }: { names: ReturnType<typeof dayNames>; label: (i: number) => string; onPick: (i: number) => void }) => (
  <View style={{ position: 'absolute', left: LEFT, right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
    {names.map((n, i) => <Pressable key={i} style={{ flex: 1 }} onPress={() => onPick(i)} accessibilityRole="button" accessibilityLabel={`${n.name} ${n.date}: ${label(i)}`} />)}
  </View>
);
const DayRow = ({ names, at }: { names: ReturnType<typeof dayNames>; at: number }) => (
  <View style={{ flexDirection: 'row', paddingLeft: LEFT }}>
    {names.map((n, i) => <View key={i} style={s.day}><T v="small" style={i === at && { color: C.ink, fontFamily: F.bold }}>{n.name}</T><T v="small" style={i === at && { color: C.ink, fontFamily: F.bold }}>{n.date}</T></View>)}
  </View>
);

const CH = 190, CTOP = 16;
/** Up to four parameters in one graph, drawn at their real level. The key says which end is good and shows the picked day. */
export function CombinedGraph({ trends, last }: { trends: Trend[]; last: string }) {
  const [w, setW] = useState(0), [picked, setPicked] = useState<number>();
  const names = dayNames(last), plot = w - LEFT;
  const newest = Math.max(...trends.map((t) => t.points.reduce((n, p, i) => (p ? i : n), 0))), at = picked ?? newest;
  const x = (i: number) => LEFT + ((i + 0.5) / DAYS) * plot;
  // Lines with the same score would hide each other, so each sits a few pixels beside the next.
  const y = (v: number, line: number) => CTOP + (1 - v) * (CH - 2 * CTOP) + (line - (trends.length - 1) / 2) * 5;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ paddingVertical: 14 }}>
      <T v="small">{names[at].name} {names[at].date}</T>
      {trends.map((t, n) => (
        <View key={t.id} style={s.key}>
          <Key shape={n} color={COLORS[n]} />
          <View style={{ flex: 1 }}><T>{t.label}</T><T v="small" style={s.tiny}>{t.highIsGood ? 'High is good' : 'Low is good'}</T></View>
          <T v="label" style={t.points[at]?.out && { color: C.red }}>{t.points[at] ? `${t.points[at].text}${t.unit ?? ''}` : '–'}</T>
        </View>
      ))}
      {w > 0 && (
        <View style={{ marginTop: 6 }}>
          <Svg width={w} height={CH}>
            {[0, 0.5, 1].map((v) => <Line key={v} x1={LEFT} x2={w} y1={y(v, (trends.length - 1) / 2)} y2={y(v, (trends.length - 1) / 2)} stroke={C.line} strokeWidth={1} />)}
            <Line x1={x(at)} x2={x(at)} y1={4} y2={CH - 4} stroke={C.soft} strokeWidth={1} />
            {trends.map((t, n) => <Path key={t.id} d={path(t.points.map((p, i) => p && [x(i), y(p.score, n)]))} stroke={COLORS[n]} strokeWidth={2} strokeLinejoin="round" fill="none" />)}
            {trends.map((t, n) => t.points.map((p, i) => p && <Mark key={t.id + i} shape={n} x={x(i)} y={y(p.score, n)} color={COLORS[n]} />))}
          </Svg>
          <T v="small" style={{ position: 'absolute', left: 0, top: CTOP - 10 }}>High</T>
          <T v="small" style={{ position: 'absolute', left: 0, top: CH - CTOP - 10 }}>Low</T>
          <DayTaps names={names} onPick={setPicked} label={(i) => trends.map((t) => `${t.label} ${t.points[i]?.text ?? 'nothing'}`).join(', ')} />
        </View>
      )}
      <DayRow names={names} at={at} />
    </View>
  );
}

const H = 170, TOP = 12;
/**
 * Water, other drinks, urine color and the time between stools, a line each over the same days. The drinks
 * share a scale in liters; the other two have their own strips below, as they are not volumes.
 */
export function IntakeGraph({ data, urine, stool, last }: { data: ReturnType<typeof drinkTrend>; urine?: Trend; stool?: Trend; last: string }) {
  const [w, setW] = useState(0), [picked, setPicked] = useState<number>();
  const names = dayNames(last), plot = w - LEFT;
  const most = Math.max(500, ...data.flatMap((d) => (d.totals ? [d.totals.water, d.totals.other] : [])));
  const step = [250, 500, 1000, 2000, 5000].find((n) => most / n <= 4) ?? 10000, top = Math.ceil(most / step) * step;
  const x = (i: number) => LEFT + ((i + 0.5) / DAYS) * plot, y = (ml: number) => TOP + (1 - ml / top) * (H - 2 * TOP);
  const strips: { trend: Trend; shape: number; height: number; marks: { at: number; label: string }[]; bands?: { from: number; to: number; color: string }[] }[] = [];
  if (urine) strips.push({ trend: urine, shape: 3, height: 96, marks: [{ at: 0, label: 'Clear' }, { at: 1, label: 'Dark' }] });
  if (stool) strips.push({ trend: stool, shape: 2, height: 136, marks: [0, ...LIMITS].map((h) => ({ at: h / STOOL_TOP, label: `${h} h` })),
    bands: [0, ...LIMITS].map((h, i, all) => ({ from: h / STOOL_TOP, to: (all[i + 1] ?? STOOL_TOP) / STOOL_TOP, color: [C.surface, '#FBEDEB', '#F6D5D1', '#EFB5AF'][i] })) });
  const newest = data.reduce((n, d, i) => (d.totals || strips.some((q) => q.trend.points[i]) ? i : n), 0), at = picked ?? newest, shown = data[at].totals;
  const lines = [{ id: 'water', name: 'Water' }, { id: 'other', name: 'Other drinks' }] as const;
  const anyDrink = data.some((d) => d.totals);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ paddingVertical: 14 }}>
      <T v="small">{names[at].name} {names[at].date}</T>
      {lines.map((l, n) => (
        <View key={l.id} style={s.key}><Key shape={n} color={COLORS[n]} /><T style={{ flex: 1 }}>{l.name}</T><T v="label">{shown ? volume(shown[l.id]) : '–'}</T></View>
      ))}
      {strips.map(({ trend, shape }) => {
        const p = trend.points[at];
        return <View key={trend.id} style={s.key}><Key shape={shape} color={COLORS[shape]} /><T>{trend.label}</T><T v="label" style={[{ flex: 1, textAlign: 'right' }, p?.out && { color: C.red }]}>{p?.text ?? '–'}</T></View>;
      })}
      {w > 0 && (
        <View style={{ marginTop: 6 }}>
          {anyDrink && (
            <View>
              <Svg width={w} height={H}>
                {Array.from({ length: top / step + 1 }, (_, i) => <Line key={i} x1={LEFT} x2={w} y1={y(i * step)} y2={y(i * step)} stroke={C.line} strokeWidth={1} />)}
                <Line x1={x(at)} x2={x(at)} y1={0} y2={H} stroke={C.soft} strokeWidth={1} />
                {lines.map((l, n) => <Path key={l.id} d={path(data.map((d, i) => d.totals && [x(i), y(d.totals[l.id])]))} stroke={COLORS[n]} strokeWidth={2} strokeLinejoin="round" fill="none" />)}
                {lines.map((l, n) => data.map((d, i) => d.totals && <Mark key={l.id + i} shape={n} x={x(i)} y={y(d.totals[l.id])} color={COLORS[n]} />))}
              </Svg>
              {Array.from({ length: top / step + 1 }, (_, i) => <T key={i} v="small" style={{ position: 'absolute', left: 0, top: y(i * step) - 10 }}>{i === 0 ? '0' : `${(i * step) / 1000} L`}</T>)}
            </View>
          )}
          {strips.map(({ trend, shape, height, marks, bands }) => {
            const uy = (v: number) => TOP + (1 - v) * (height - 2 * TOP);
            return <View key={trend.id}>
              <Svg width={w} height={height}>
                {bands?.map((q) => <Rect key={q.from} x={LEFT} width={plot} y={uy(q.to)} height={uy(q.from) - uy(q.to)} fill={q.color} />)}
                {marks.map((q) => <Line key={q.at} x1={LEFT} x2={w} y1={uy(q.at)} y2={uy(q.at)} stroke={C.line} strokeWidth={1} />)}
                <Line x1={x(at)} x2={x(at)} y1={0} y2={height} stroke={C.soft} strokeWidth={1} />
                <Path d={path(trend.points.map((p, i) => p && [x(i), uy(p.score)]))} stroke={COLORS[shape]} strokeWidth={2} strokeLinejoin="round" fill="none" />
                {trend.points.map((p, i) => p && <Mark key={i} shape={shape} x={x(i)} y={uy(p.score)} color={COLORS[shape]} />)}
              </Svg>
              {marks.map((q) => <T key={q.at} v="small" style={{ position: 'absolute', left: 0, top: uy(q.at) - 10 }}>{q.label}</T>)}
            </View>;
          })}
          <DayTaps names={names} onPick={setPicked} label={(i) => [
            data[i].totals ? `water ${volume(data[i].totals.water)}, other drinks ${volume(data[i].totals.other)}` : 'no drinks logged', ...strips.map((q) => `${q.trend.label.toLowerCase()} ${q.trend.points[i]?.text ?? 'nothing'}`)].join(', ')} />
        </View>
      )}
      <DayRow names={names} at={at} />
    </View>
  );
}

const s = StyleSheet.create({
  key: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  day: { flex: 1, alignItems: 'center' },
  line: { borderBottomWidth: 1, borderBottomColor: C.bg },
  tiny: { fontSize: 13, lineHeight: 16 },
});
