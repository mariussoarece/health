import { useEffect, useState } from 'react';
import { Linking, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NumberInput } from '../../components/Sections';
import { Button, C, Panel, T, s } from '../../components/ui';
import { doshaOf } from '../../lib/dosha';
import { connectWatch, eraseAll, refresh, updateSettings, useSettings } from '../../lib/store';
import { askPermission, getPermission, type Permission } from '../../reminder';
import * as watch from '../../watch';

/** The page is `store/privacy.html`. The same address goes into both stores. */
const PRIVACY_POLICY = 'https://myritmio.com/bodylore/';

export default function SettingsScreen() {
  const settings = useSettings();
  const [permission, setPermission] = useState<Permission>(), [can, setCan] = useState(false);
  const [failed, setFailed] = useState(false), [sure, setSure] = useState(false);
  useEffect(() => { getPermission().then(setPermission, () => {}); watch.available().then(setCan, () => {}); }, []);
  const dosha = doshaOf(settings);
  const row = { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 } as const;
  const track = { true: C.indigo, false: C.line };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page}>
        <T v="title">Settings</T>
        <Panel>
          <View style={row}>
            <View style={{ flex: 1 }}>
              <T v="label">Message at 21:00</T>
              <T v="small">Every evening: your report, or a nudge if the day is still empty.</T>
            </View>
            <Switch accessibilityLabel="Message at 21:00" trackColor={track} thumbColor="#fff" value={settings.messageOn && permission === 'granted'} onValueChange={async (on) => {
              if (on && permission !== 'granted') setPermission(await askPermission().catch(() => 'denied' as const));
              updateSettings({ messageOn: on }); refresh();
            }} />
          </View>
          {permission === 'denied' && settings.messageOn && (
            <View style={{ gap: 10, paddingBottom: 16 }}>
              <T v="small">Notifications are switched off for this app on your phone.</T>
              <Button quiet label="Open phone settings" onPress={() => { Linking.openSettings().catch(() => {}); }} />
            </View>
          )}
          <View style={[row, s.divided]}>
            <View style={{ flex: 1 }}>
              <T v="label">Read my watch</T>
              <T v="small">{failed ? `Access was not granted. Allow it in ${watch.sourceName} and try again.` : can ? `Through ${watch.sourceName}.` : 'Not available on this device. Type your vitals in instead.'}</T>
            </View>
            <Switch accessibilityLabel="Read my watch" trackColor={track} thumbColor="#fff" disabled={!can} value={settings.watchConnected} onValueChange={async (on) => {
              if (on) setFailed(!(await connectWatch().catch(() => false)));
              else { setFailed(false); updateSettings({ watchConnected: false }); }
            }} />
          </View>
        </Panel>
        <Panel>
          <View style={row}>
            <View style={{ flex: 1 }}><T v="label">Your height</T><T v="small">Also used to judge your waist.</T></View>
            <NumberInput label="Your height, cm" accept={[100, 230]} value={settings.heightCm} onSave={(heightCm) => updateSettings({ heightCm })} />
            <T v="small" style={{ width: 22 }}>cm</T>
          </View>
          <View style={[row, s.divided]}>
            <View style={{ flex: 1 }}><T v="label">Your weight</T></View>
            <NumberInput label="Your weight, kg" accept={[25, 300]} value={settings.weightKg} onSave={(weightKg) => updateSettings({ weightKg })} />
            <T v="small" style={{ width: 22 }}>kg</T>
          </View>
          <View style={[s.divided, { paddingVertical: 16, gap: 6 }]}>
            <T v="label">Your dosha by build</T>
            {dosha ? (<>
              <T v="title" style={{ color: C.indigo }}>{dosha.name}</T>
              <T>Your height and weight suggest {dosha.build}. {dosha.meaning}</T>
              {dosha.note && <T>{dosha.note}</T>}
              <T v="small">Build is only one sign. An Ayurvedic practitioner also looks at skin, digestion, sleep, pulse and temperament, so your full constitution can differ.</T>
            </>) : <T v="small">Fill in your height and weight to see it.</T>}
          </View>
        </Panel>
        <Panel style={{ paddingVertical: 16, gap: 10 }}>
          <T v="label">Privacy</T>
          <T>Everything you log, and everything read from your watch, stays on this phone. The app has no account and no server. Removing the app removes the data.</T>
          <Button quiet label="Read the privacy policy" onPress={() => { Linking.openURL(PRIVACY_POLICY).catch(() => {}); }} />
        </Panel>
        <Panel style={{ paddingVertical: 16, gap: 10 }}>
          <T v="label">What this app is not</T>
          <T>Bodylore is a wellness journal, not a medical device. It does not diagnose, treat, cure, or prevent any medical condition. Ask a doctor before making any decision about your health.</T>
          <T>The ranges are for resting adults, not for children or pregnancy, and your doctor’s targets for you come first.</T>
        </Panel>
        {sure ? (
          <Panel style={{ paddingVertical: 16, gap: 12 }}>
            <T>This erases every day you logged. It cannot be undone.</T>
            <Button quiet danger label="Erase everything" onPress={() => { void eraseAll(); setSure(false); }} />
            <Button quiet label="Keep my data" onPress={() => setSure(false)} />
          </Panel>
        ) : <Button quiet danger label="Erase all my data" onPress={() => setSure(true)} />}
      </ScrollView>
    </SafeAreaView>
  );
}
