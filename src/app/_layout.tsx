import { AlegreyaSans_400Regular } from '@expo-google-fonts/alegreya-sans/400Regular';
import { AlegreyaSans_500Medium } from '@expo-google-fonts/alegreya-sans/500Medium';
import { AlegreyaSans_700Bold } from '@expo-google-fonts/alegreya-sans/700Bold';
import { AlegreyaSans_800ExtraBold } from '@expo-google-fonts/alegreya-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { View } from 'react-native';
import { C, F } from '../components/ui';
import { start, useReady } from '../lib/store';
import { useMessageTap } from '../reminder';
import type { MessageKind } from '../reminder/when';

/** Mounted only when the screens exist, so a tap that starts the app still has somewhere to go. */
function MessageTap() {
  useMessageTap(useCallback((day: string, kind: MessageKind) =>
    router.navigate({ pathname: kind === 'report' ? '/report' : '/', params: { day, view: 'health' } }), []));
  return null;
}

export default function Root() {
  const [fonts, fontError] = useFonts({ AlegreyaSans_400Regular, AlegreyaSans_500Medium, AlegreyaSans_700Bold, AlegreyaSans_800ExtraBold });
  const ready = useReady();
  useEffect(() => { void start(); }, []);
  if (!ready || !(fonts || fontError)) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: C.bg }, headerShadowVisible: false, headerTintColor: C.indigo,
        headerTitleStyle: { fontFamily: F.bold, fontSize: 20, color: C.ink } as object, contentStyle: { backgroundColor: C.bg },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
        <Stack.Screen name="section/[id]" options={{ headerBackTitle: 'Back' }} />
      </Stack>
      <MessageTap />
    </>
  );
}
