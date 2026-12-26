import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../../components/ui';

const icon = (name: 'create' | 'body' | 'settings') => ({ focused }: { focused: boolean }) =>
  <Ionicons name={focused ? name : `${name}-outline`} size={22} color={focused ? C.indigo : C.soft} />;

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: C.indigo, tabBarInactiveTintColor: C.soft,
      tabBarLabelStyle: { fontFamily: F.bold, fontSize: 12, lineHeight: 15 }, tabBarStyle: { height: 60 + bottom, paddingTop: 4, backgroundColor: C.surface, borderTopColor: C.line },
      sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Log', tabBarIcon: icon('create') }} />
      <Tabs.Screen name="report" options={{ title: 'Report', tabBarIcon: icon('body') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings') }} />
    </Tabs>
  );
}
