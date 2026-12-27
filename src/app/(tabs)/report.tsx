import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BodyMap } from '../../components/BodyMap';
import { DayPicker } from '../../components/DayPicker';
import { Journal } from '../../components/Journal';
import { CombinedGraph, IntakeGraph, WeekGraph } from '../../components/WeekGraph';
import { Button, C, F, Panel, Switcher, T, s } from '../../components/ui';
import { isDayKey } from '../../lib/dates';
import { ORGANS } from '../../lib/patterns';
import { recorded } from '../../lib/recorded';
import { buildReport } from '../../lib/report';
import { stoolGap } from '../../lib/stool';
import { ENERGY, MOOD, drinkTrend, pickTrends, trends } from '../../lib/trend';
import { VITALS } from '../../lib/schema';
import { getDay, useDay, useSettings, useToday, useVersion } from '../../lib/store';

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
  // Editing an earlier day means leaving this tab, so coming back must read the week again.
  const version = useVersion();
  const gap = useMemo(() => stoolGap(getDay, key), [version, key]);
  const r = useMemo(() => buildReport(day, settings, gap), [day, settings, gap]);
  const sections = useMemo(() => recorded(day, settings, gap), [day, settings, gap]);
  const lines = useMemo(() => trends(getDay, key, settings), [version, key, settings]);
  const energy = pickTrends(lines, ENERGY), mood = pickTrends(lines, MOOD), urine = lines.find((l) => l.id === 'urine'), stool = lines.find((l) => l.id === 'stool');
  const vitals = pickTrends(lines, VITALS.map((v) => v.id));
  const drinks = useMemo(() => drinkTrend(getDay, key), [version, key]);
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
          {r.flags.some((f) => f.urgent) && (
            <View style={{ gap: 12 }}>
              {r.flags.filter((f) => f.urgent).map((f) => (
                <Panel key={f.title} style={{ paddingVertical: 14, gap: 4, backgroundColor: C.redWash }}>
                  <T v="label" style={{ color: C.red }}>Act on this: {f.title.toLowerCase()}</T>
                  <T>{f.text}</T>
                </Panel>
              ))}
            </View>
          )}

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

          <View style={{ gap: 12 }}>
            <T v="heading">Everything you recorded</T>
            <T v="small">Red is outside the usual.</T>
            <Panel>
              {sections.map((x, i) => (
                <View key={x.id} style={[{ paddingVertical: 12 }, i > 0 && s.divided]}>
                  <T v="label">{x.title}</T>
                  <T v="small">
                    {x.items.map((item, n) => (
                      <Fragment key={n}>{n > 0 && ', '}<T v="small" style={item.out && { color: C.red, fontFamily: F.bold }}>{item.text}</T></Fragment>
                    ))}
                  </T>
                </View>
              ))}
            </Panel>
            {r.flags.filter((f) => !f.urgent).map((f) => (
              <Panel key={f.title} style={{ paddingVertical: 14, gap: 4 }}>
                <T v="label">{f.title}</T>
                <T>{f.text}</T>
              </Panel>
            ))}
          </View>

          {(lines.length > 0 || drinks.some((d) => d.totals)) && (
            <View style={{ gap: 12 }}>
              <T v="heading">Your last 7 days</T>
              <T v="small">For happiness and energy, a high line is good. For brain fog, stress, mucus, stuffy nose, dark circles and urine color, a low line is good. For stool, up to 30 hours between them is fine. Tap a day to see its values. Red is outside the usual.</T>
              {energy.length > 0 && <><T v="label" style={{ marginTop: 6 }}>Energy and clarity</T><Panel><CombinedGraph key={key} trends={energy} last={key} /></Panel></>}
              {(urine || stool || drinks.some((d) => d.totals)) && <><T v="label" style={{ marginTop: 6 }}>Food & Hydration</T><Panel><IntakeGraph key={key} data={drinks} urine={urine} stool={stool} last={key} /></Panel></>}
              {mood.length > 0 && <><T v="label" style={{ marginTop: 6 }}>Mood and signs</T><Panel><CombinedGraph key={key} trends={mood} last={key} /></Panel></>}
              {vitals.length > 0 && <>
                <T v="label" style={{ marginTop: 6 }}>Vitals</T>
                <T v="small">The bottom line is the typical range. The further a value is outside it, too low or too high, the higher the point. Tap a row to see the values.</T>
                <Panel><WeekGraph key={key} trends={vitals} last={key} /></Panel>
              </>}
            </View>
          )}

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
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}
