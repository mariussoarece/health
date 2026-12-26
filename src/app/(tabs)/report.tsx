import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BodyMap } from '../../components/BodyMap';
import { DayPicker } from '../../components/DayPicker';
import { Journal } from '../../components/Journal';
import { RangeGraph } from '../../components/RangeGraph';
import { Button, C, Panel, Switcher, T, s } from '../../components/ui';
import { isDayKey } from '../../lib/dates';
import { ORGANS } from '../../lib/patterns';
import { buildReport } from '../../lib/report';
import { useDay, useSettings, useToday } from '../../lib/store';

const list = (words: string[]) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
const capital = (t: string) => t[0].toUpperCase() + t.slice(1);

const VIEWS = [{ id: 'health', label: 'Health' }, { id: 'thoughts', label: 'Grateful and major things' }];

export default function ReportScreen() {
  const today = useToday();
  const params = useLocalSearchParams<{ day?: string; view?: string }>();
  const [picked, setPicked] = useState<string>();
  useEffect(() => { if (isDayKey(params.day)) setPicked(params.day === today ? undefined : params.day); }, [params.day]);
  const key = picked ?? today;
  const [day] = useDay(key);
  const settings = useSettings();
  const r = useMemo(() => buildReport(day, settings), [day, settings]);
  const change = (k: string) => { setPicked(k === today ? undefined : k); router.setParams({ day: k }); };

  const written = params.view === 'thoughts';
  const views = <Switcher options={VIEWS} value={written ? 'thoughts' : 'health'} onPick={(view) => router.setParams({ view })} />;

  if (written) return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[s.page, { gap: 20 }]}>{views}<Journal /></ScrollView>
    </SafeAreaView>
  );
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[s.page, { gap: 28 }]}>
        {views}
        <DayPicker day={key} today={today} onChange={change} />
        {r.empty ? (
          <Panel style={{ paddingVertical: 20, gap: 14 }}>
            <T>Nothing was logged on this day, so there is no report.</T>
            <Button label="Go to the log" onPress={() => router.navigate('/')} />
          </Panel>
        ) : (<>
          <View style={{ gap: 12 }}>
            <T v="heading">What stands out</T>
            {r.organs.length > 0 && <T v="label">Today’s signs gather mostly around your {list(r.organs.slice(0, 3).map((o) => ORGANS[o.id].toLowerCase()))}.</T>}
            <T>{r.signs.length ? `${capital(list(r.signs.map((x) => x.label)))}.` : 'Everything you logged sits in its usual range.'}</T>
            {r.flags.map((f) => (
              <Panel key={f.title} style={{ paddingVertical: 14, gap: 4, backgroundColor: f.urgent ? C.redWash : C.surface }}>
                <T v="label" style={f.urgent && { color: C.red }}>{f.urgent ? `Act on this: ${f.title.toLowerCase()}` : f.title}</T>
                <T>{f.text}</T>
              </Panel>
            ))}
          </View>

          <View style={{ gap: 12 }}>
            <T v="heading">How four traditions read it</T>
            <T v="small">These are traditional interpretations, not a medical diagnosis. Do not start, stop or delay a treatment because of them.</T>
            <Panel>
              {r.traditions.map((t, i) => (
                <View key={t.id} style={[{ paddingVertical: 16, gap: 8 }, i > 0 && s.divided]}>
                  <T v="label" style={{ color: C.indigo }}>{t.name}</T>
                  {t.patterns.length === 0 && <T>Nothing you logged points to a pattern. {t.idea}</T>}
                  {t.patterns.map((p) => (
                    <View key={p.name} style={{ gap: 3 }}>
                      <T v="label">{p.name}{p.because.length === 1 ? ', a faint hint' : ''}</T>
                      <T>{p.meaning} {p.advice}</T>
                      <T v="small">Because of {list(p.because)}.</T>
                    </View>
                  ))}
                </View>
              ))}
            </Panel>
          </View>

          <View style={{ gap: 12 }}>
            <T v="heading">Your numbers</T>
            {r.measures.length ? (<>
              <T v="small">The shaded part is the typical range for a resting adult. Tap a row to see the last 14 days.</T>
              <Panel><RangeGraph key={key} measures={r.measures} day={key} /></Panel>
            </>) : <T>Fill in Vitals or Thoughts and your numbers appear here as a graph.</T>}
          </View>

          <View style={{ gap: 12 }}>
            <T v="heading">Your body today</T>
            <T v="small">{r.organs.length
              ? 'Red marks an organ that several of today’s signs, or one strong sign, are linked to. Some links are medical, others traditional. It does not mean the organ is ill.'
              : 'No organ gathered enough signs today to be marked.'}</T>
            <Panel style={{ paddingHorizontal: 4, paddingVertical: 14 }}><BodyMap organs={r.organs.map((o) => o.id)} /></Panel>
            {r.organs.length > 0 && (
              <Panel>
                {r.organs.map((o, i) => (
                  <View key={o.id} style={[{ paddingVertical: 12 }, i > 0 && s.divided]}>
                    <T v="label">{ORGANS[o.id]}</T>
                    <T v="small">{capital(list(o.because))}</T>
                  </View>
                ))}
              </Panel>
            )}
          </View>
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}
