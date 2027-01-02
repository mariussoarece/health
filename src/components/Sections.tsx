import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { clock } from '../lib/dates';
import {
  ABDOMEN_REGIONS, ABDOMEN_STATES, FIELDS, PAIN_AREAS, PAIN_CENTER, PAIN_OLD, PAIN_SIDES, STOOL_COLORS, STOOL_TYPES, URINE_COLORS, VITALS,
  labelOf, toggleCraving, type Vital,
} from '../lib/schema';
import { connectWatch, newId, useDay, useSettings, without } from '../lib/store';
import type { Day, SectionId, StoolEntry, UrineEntry } from '../lib/types';
import * as watch from '../watch';
import { Button, C, Chips, F, FieldBlock, Panel, Scale, T } from './ui';
import { TimeWheel } from './TimeWheel';

type P = { day: Day; update: (c: (d: Day) => Partial<Day>) => void };
const toggle = <T extends Record<string, unknown>>(o: T, key: string, value: unknown): T =>
  o[key] === value ? without(o, key) : { ...o, [key]: value };

export function Questions({ id, day, update }: P & { id: SectionId }) {
  return (
    <Panel>
      {FIELDS[id]!.map((f, i) => (
        <FieldBlock key={f.id} label={f.label} first={i === 0}>
          {f.kind === 'scale' ? (
            <Scale label={f.label} low={f.low} high={f.high} value={day.scales[f.id]} onPick={(n) => update((d) => ({ scales: toggle(d.scales, f.id, n) }))} />
          ) : f.kind === 'text' ? (
            <TextInput multiline value={day.notes[f.id] ?? ''} accessibilityLabel={f.label} placeholder={f.placeholder} placeholderTextColor={C.soft} style={s.note}
              onChangeText={(text) => update((d) => ({ notes: text.trim() ? { ...d.notes, [f.id]: text } : without(d.notes, f.id) }))} />
          ) : f.kind === 'cravings' ? (
            <Chips options={f.options} value={day.cravings} onPick={(c) => update((d) => ({ cravings: toggleCraving(d.cravings, c) }))} />
          ) : (
            <Chips options={f.options} value={day.choices[f.id]} onPick={(c) => update((d) => ({ choices: toggle(d.choices, f.id, c) }))} />
          )}
        </FieldBlock>
      ))}
    </Panel>
  );
}

export function Elimination({ day, update }: P) {
  const [open, setOpen] = useState<string>();
  // The open entry keeps its place in the list while its time is being turned.
  const [heldTime, setHeldTime] = useState('');
  // A new urine entry. It is saved, and its form disappears, when "Add urine" is pressed again.
  const [draft, setDraft] = useState<UrineEntry & { timed?: boolean }>();
  const [showSaved, setShowSaved] = useState(false);
  const add = (kind: 'stool' | 'urine') => {
    const id = newId(), time = clock(new Date());
    update((d) => ({ [kind]: [...d[kind], { id, time }] }));
    setOpen(id); setHeldTime(time);
  };
  const edit = (kind: 'stool' | 'urine', id: string, change: Partial<StoolEntry>) =>
    update((d) => ({ [kind]: (d[kind] as StoolEntry[]).map((e) => (e.id === id ? { ...e, ...change } : e)) }));
  const remove = (kind: 'stool' | 'urine', id: string) => update((d) => ({ [kind]: (d[kind] as StoolEntry[]).filter((e) => e.id !== id) }));

  const ready = !!draft && (!!draft.color || !!draft.timed);
  const pressUrine = () => {
    if (!draft) { setShowSaved(false); setOpen(undefined); setDraft({ id: newId(), time: clock(new Date()) }); return; }
    const { id, time, color } = draft;
    if (ready) update((d) => ({ urine: [...d.urine, { id, time, ...(color && { color }) }] }));
    setDraft(undefined);
  };
  /** A wheel that is still turning when the entry is saved reports its time a moment later, so that must reach the saved entry too. */
  const setDraftTime = (id: string, time: string) => {
    setDraft((d) => (d?.id === id ? { ...d, time, timed: true } : d));
    edit('urine', id, { time });
  };

  const place = (e: { id: string; time: string }) => (e.id === open ? heldTime : e.time);
  const block = (kind: 'stool' | 'urine', title: string) => {
    const colors = kind === 'stool' ? STOOL_COLORS : URINE_COLORS;
    const list = [...(day[kind] as (StoolEntry & UrineEntry)[])].sort((a, b) => place(a).localeCompare(place(b)));
    return (
      <View style={{ gap: 10 }}>
        <T v="heading">{title}</T>
        {list.length > 0 && (kind === 'stool' || showSaved) && (
          <Panel>
            {list.map((e, i) => {
              const color = colors.find((c) => c.id === e.color);
              const text = [e.type && STOOL_TYPES[e.type], color?.label].filter(Boolean).join(', ') || (kind === 'stool' ? 'Add details' : 'No color');
              return (
                <View key={e.id} style={i > 0 && s.divided}>
                  <Pressable accessibilityRole="button" accessibilityLabel={[title, e.time, text].filter(Boolean).join(', ')} accessibilityState={{ expanded: open === e.id }} onPress={() => { setOpen(open === e.id ? undefined : e.id); setHeldTime(e.time); }} style={s.entry}>
                    <T v="label" style={{ width: 52, fontVariant: ['tabular-nums'] }}>{e.time}</T>
                    {color && <View style={[s.dot, { backgroundColor: color.swatch }]} />}
                    <T style={{ flex: 1 }}>{text}</T>
                    <T v="small" style={{ color: C.indigo }}>{open === e.id ? 'Close' : 'Edit'}</T>
                  </Pressable>
                  {open === e.id && (
                    <View style={{ gap: 14, paddingBottom: 18 }}>
                      <TimeWheel value={e.time} onChange={(time) => edit(kind, e.id, { time })} />
                      {kind === 'stool' && (<>
                        <T v="label">Consistency</T>
                        <Chips options={STOOL_TYPES.slice(1).map((label, n) => ({ id: String(n + 1), label }))} value={e.type ? String(e.type) : undefined}
                          onPick={(t) => edit(kind, e.id, { type: Number(t) === e.type ? undefined : Number(t) })} />
                      </>)}
                      <T v="label">Color</T>
                      <Chips options={colors} value={e.color} onPick={(c) => edit(kind, e.id, { color: c === e.color ? undefined : c })} />
                      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => remove(kind, e.id)}><T v="label" style={{ color: C.soft }}>Remove this entry</T></Pressable>
                    </View>
                  )}
                </View>
              );
            })}
          </Panel>
        )}
        {kind === 'stool' ? <Button quiet label="Add stool" onPress={() => add(kind)} /> : (<>
          {draft && (
            <Panel style={{ paddingVertical: 16, gap: 14 }}>
              <TimeWheel key={draft.id} value={draft.time} onChange={(time) => setDraftTime(draft.id, time)} />
              <T v="label">Color</T>
              <Chips options={URINE_COLORS} value={draft.color} onPick={(c) => setDraft((d) => d && { ...d, color: c === d.color ? undefined : c })} />
            </Panel>
          )}
          <Button quiet={!ready} label="Add urine" onPress={pressUrine} />
          {!draft && list.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSaved }} hitSlop={8} onPress={() => { setShowSaved(!showSaved); setOpen(undefined); }} style={{ alignSelf: 'center', paddingVertical: 6 }}>
              <T v="small" style={{ color: C.indigo }}>{showSaved ? 'Hide' : `${list.length} saved. Change`}</T>
            </Pressable>
          )}
        </>)}
      </View>
    );
  };
  return <>{block('stool', 'Stool')}{block('urine', 'Urine')}</>;
}

export function Physical({ day, update }: P) {
  const [region, setRegion] = useState<string>(), [area, setArea] = useState<string>();
  const pick = (a: string) => setArea(a === area ? undefined : a);
  const center = [...PAIN_CENTER, ...PAIN_OLD.filter((a) => day.pain[a.id])];
  // Opens right under the place that was tapped.
  const level = area && (
    <View style={{ gap: 14 }}>
      <T v="label">{labelOf(PAIN_AREAS, area)}</T>
      <Scale label={labelOf(PAIN_AREAS, area)!} low="Barely there" high="Worst possible" value={day.pain[area]} onPick={(n) => update((d) => ({ pain: toggle(d.pain, area, n) }))} />
      {!!day.pain[area] && <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { update((d) => ({ pain: without(d.pain, area) })); setArea(undefined); }}><T v="label" style={{ color: C.soft }}>No pain here</T></Pressable>}
    </View>
  );
  return (
    <>
      <View style={{ gap: 10 }}>
        <T v="heading">Abdominal palpation</T>
        <T v="small">Lie down, press gently with flat fingers, then tap each area to say how it felt. Your right side is on the left of the drawing.</T>
        <Panel style={{ paddingVertical: 16, gap: 14 }}>
          <View style={s.belly}>
            {ABDOMEN_REGIONS.map((r) => {
              const state = day.abdomen[r.id], on = region === r.id, bad = state && state !== 'soft';
              return (
                <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`${r.label}: ${labelOf(ABDOMEN_STATES, state) ?? 'not checked'}`} accessibilityState={{ selected: on }}
                  onPress={() => setRegion(on ? undefined : r.id)} style={[s.region, state && { backgroundColor: bad ? C.redWash : C.wash }, on && { borderColor: C.indigo }]}>
                  <T v="small" style={{ textAlign: 'center' }}>{r.label}</T>
                  {state && <T v="label" style={{ color: bad ? C.red : C.ink, textAlign: 'center' }}>{labelOf(ABDOMEN_STATES, state)}</T>}
                </Pressable>
              );
            })}
          </View>
          {region && (<>
            <T v="label">{labelOf(ABDOMEN_REGIONS, region)} feels</T>
            <Chips options={ABDOMEN_STATES} value={day.abdomen[region]} onPick={(st) => update((d) => ({ abdomen: toggle(d.abdomen, region, st) }))} />
          </>)}
        </Panel>
      </View>
      <View style={{ gap: 10 }}>
        <T v="heading">Pain</T>
        <T v="small">Tap where it hurts, then how much.</T>
        <Panel style={{ paddingVertical: 16, gap: 14 }}>
          <Chips value={[...Object.keys(day.pain), ...(area ? [area] : [])]} onPick={pick}
            options={center.map((a) => ({ ...a, label: day.pain[a.id] ? `${a.label} ${day.pain[a.id]}` : a.label }))} />
          {center.some((a) => a.id === area) && level}
        </Panel>
        <Panel>
          {PAIN_SIDES.map(({ part, right, left }, i) => (
            <View key={part} style={i > 0 && s.divided}>
              <View style={s.sides}>
                <T style={{ flex: 1 }}>{part}</T>
                {([['Right', right], ['Left', left]] as const).map(([side, a]) => {
                  const n = day.pain[a.id];
                  return (
                    <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`${a.label}: ${n ? `pain ${n} of 10` : 'no pain logged'}`} accessibilityState={{ expanded: area === a.id }}
                      onPress={() => pick(a.id)} style={({ pressed }) => [s.side, !!n && { backgroundColor: C.turmeric }, area === a.id && { borderColor: C.indigo }, pressed && { opacity: 0.7 }]}>
                      <T style={!!n && { fontFamily: F.bold }}>{n ? `${side} ${n}` : side}</T>
                    </Pressable>
                  );
                })}
              </View>
              {(area === right.id || area === left.id) && <View style={{ paddingBottom: 18 }}>{level}</View>}
            </View>
          ))}
        </Panel>
      </View>
    </>
  );
}

const toNumber = (text: string) => (/^\d+([.,]\d+)?$/.test(text.trim()) ? Number(text.trim().replace(',', '.')) : undefined);

/** Keeps what is being typed; only a complete, believable number is handed on. */
export function NumberInput({ value, placeholder, accept, label, onSave }: { value?: number; placeholder?: string; accept: [number, number]; label: string; onSave: (n?: number) => void }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const [focused, setFocused] = useState(false);
  // Outside changes (the watch, another day) only land when nobody is typing here.
  useEffect(() => {
    if (focused) return;
    setText((t) => {
      const x = toNumber(t);
      if (value !== undefined) return x === value ? t : String(value);
      return x !== undefined && x >= accept[0] && x <= accept[1] ? '' : t;
    });
  }, [value, focused]);
  const n = toNumber(text), wrong = text.trim() !== '' && (n === undefined || n < accept[0] || n > accept[1]);
  return (
    <View style={{ alignItems: 'flex-end' }}>
      <TextInput value={text} accessibilityLabel={label} keyboardType="decimal-pad" placeholder={placeholder} placeholderTextColor={C.soft} selectTextOnFocus
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onChangeText={(t) => { setText(t); const x = toNumber(t); onSave(x !== undefined && x >= accept[0] && x <= accept[1] ? x : undefined); }}
        style={[s.number, wrong && { borderColor: C.red }]} />
      {wrong && <T v="small" style={{ color: C.red }}>{accept[0]} to {accept[1]}</T>}
    </View>
  );
}

export function Vitals({ day, update }: P) {
  const settings = useSettings();
  const [can, setCan] = useState<boolean>(), [failed, setFailed] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { watch.available().then(setCan, () => setCan(false)); }, []);
  const save = (v: Vital, n?: number) => update((d) => ({ manual: n === undefined ? without(d.manual, v.id) : { ...d.manual, [v.id]: n } }));
  return (
    <>
      {can && !settings.watchConnected && (
        <Panel style={{ paddingVertical: 16, gap: 12 }}>
          <T v="label">Do you wear a watch?</T>
          <T>Allow access through {watch.sourceName} and whatever your watch measures fills in by itself. You type the rest.</T>
          {failed && <T style={{ color: C.red }}>Access was not granted. You can allow it in {watch.sourceName}, then try again.</T>}
          <Button disabled={busy} label="Connect my watch" onPress={async () => {
            setBusy(true); setFailed(!(await connectWatch().catch(() => false))); setBusy(false);
          }} />
        </Panel>
      )}
      <Panel>
        {VITALS.map((v, i) => {
          const auto = day.watch[v.id], typed = day.manual[v.id];
          return (
            <View key={v.id} style={[s.vital, i > 0 && s.divided]}>
              <View style={{ flex: 1 }}>
                <T v="label">{v.label}</T>
                {v.id === 'waist' && <T v="small">Around your belly, just above the hip bones, after breathing out.</T>}
                <T v="small">Typical: {v.id !== 'waist' ? v.typical
                  : settings.heightCm ? `below ${settings.heightCm / 2} cm, half your height (NICE)` : 'less than half your height (NICE). Add your height in Settings.'}</T>
                {auto && typed === undefined && <T v="small" style={{ color: C.indigo }}>From {auto.fromWatch ? 'your watch' : watch.sourceName}</T>}
              </View>
              <NumberInput label={`${v.label}, ${v.unit}`} accept={v.accept} value={typed ?? auto?.value} onSave={(n) => save(v, n === auto?.value ? undefined : n)} />
              <T v="small" style={{ width: 46 }}>{v.unit}</T>
            </View>
          );
        })}
      </Panel>
    </>
  );
}

const s = StyleSheet.create({
  note: { minHeight: 96, borderRadius: 8, borderWidth: 1.5, borderColor: C.line, padding: 12, textAlignVertical: 'top', fontFamily: F.regular, fontSize: 18, lineHeight: 25, color: C.ink },
  divided: { borderTopWidth: 1, borderTopColor: C.line },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(26,33,68,.28)' },
  belly: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  sides: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60 },
  side: { width: 92, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'transparent', backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  region: { flexBasis: '32%', flexGrow: 1, height: 74, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderWidth: 2, borderColor: 'transparent' },
  vital: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  number: { width: 86, height: 46, borderRadius: 8, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.surface, textAlign: 'right', paddingHorizontal: 10, fontFamily: F.bold, fontSize: 20, color: C.ink },
});
