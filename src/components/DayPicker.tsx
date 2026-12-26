import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';
import { longDate, relativeDay, shift } from '../lib/dates';
import { C, T } from './ui';

export function DayPicker({ day, today, onChange }: { day: string; today: string; onChange: (key: string) => void }) {
  const title = relativeDay(day, today), last = day >= today;
  const arrow = (by: number, icon: 'chevron-back' | 'chevron-forward', name: string, off = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ disabled: off }} disabled={off} onPress={() => onChange(shift(day, by))}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.wash, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : 1 }}>
      <Ionicons name={icon} size={22} color={C.indigo} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <T v="title">{title === longDate(day) ? longDate(day).split(', ')[1] : title}</T>
        <T v="small">{longDate(day)}</T>
      </View>
      {arrow(-1, 'chevron-back', 'Day before')}{arrow(1, 'chevron-forward', 'Day after', last)}
    </View>
  );
}
