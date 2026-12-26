import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';
import { FoodLog } from '../../components/FoodLog';
import { Elimination, Physical, Questions, Vitals } from '../../components/Sections';
import { s } from '../../components/ui';
import { isDayKey, relativeDay } from '../../lib/dates';
import { SECTIONS } from '../../lib/schema';
import { useDay, useToday } from '../../lib/store';

export default function SectionScreen() {
  const { id, day } = useLocalSearchParams<{ id: string; day?: string }>();
  const today = useToday();
  const key = isDayKey(day) ? day : today;
  const [data, update] = useDay(key);
  const section = SECTIONS.find((x) => x.id === id);
  if (!section) return <Redirect href="/" />;
  const p = { day: data, update };
  return (
    <>
      <Stack.Screen options={{ title: key === today ? section.title : `${section.title}, ${relativeDay(key, today)}` }} />
      {section.id === 'food' ? <FoodLog key={key} day={key} /> : (
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {section.id === 'elimination' ? <Elimination {...p} />
            : section.id === 'physical' ? <Physical {...p} />
            : section.id === 'vitals' ? <Vitals {...p} />
            : <Questions id={section.id} {...p} />}
        </ScrollView>
      )}
    </>
  );
}
