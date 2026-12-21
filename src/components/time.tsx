import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { StyleSheet, View } from 'react-native';
import { hourlySlots, toTime } from '@/domain/schedule';
import { formatTime, useLang, useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { RollingValue } from '@/motion/RollingValue';
import { Swap } from '@/motion/Swap';
import { color, radius, space, type } from '@/theme';
import { Segmented } from './choices';
import { Icon } from './Icon';
import { Badge, Card, Divider, ListRow, Rows, Txt } from './ui';

export type Interval = { every: number; from: number; to: number };
export const DEFAULT_INTERVAL: Interval = { every: 3, from: 8, to: 20 };

/** Sélecteur d'heure du téléphone. */
export function pickTime(current: string, lang: 'fr' | 'en', onPick: (time: string) => void) {
  const value = new Date();
  value.setHours(Number(current.slice(0, 2)), Number(current.slice(3, 5)), 0, 0);
  DateTimePickerAndroid.open({ value, mode: 'time', is24Hour: lang === 'fr', onValueChange: (_, date) => onPick(toTime(date.getHours() * 60 + date.getMinutes())) });
}

export function TimeRows({ slots, onChange }: { slots: string[]; onChange: (slots: string[]) => void }) {
  const t = useT();
  const lang = useLang();
  const labels = slots.length > 1 ? [t.rhythm.first, t.rhythm.second] : [t.settings.time];
  return (
    <Rows>
      {slots.map((time, i) => (
        <ListRow key={i} title={labels[i] ?? t.settings.time} value={formatTime(time, lang)} onPress={() => pickTime(time, lang, (next) => onChange(slots.map((x, k) => (k === i ? next : x))))} />
      ))}
    </Rows>
  );
}

function Hour({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (h: number) => void }) {
  const t = useT();
  const lang = useLang();
  const step = (by: number) => onChange(Math.min(max, Math.max(min, value + by)));
  return (
    <View style={s.hour}>
      <Txt as="detail" tint={color.secondary}>{label}</Txt>
      <View style={s.tile}>
        <Press scaleTo={0.88} disabled={value <= min} onPress={() => step(-1)} accessibilityLabel={t.rhythm.earlier(label)} style={[s.step, value <= min && s.off]}><Icon name="minus" size={18} /></Press>
        <RollingValue value={formatTime(toTime(value * 60), lang)} style={type.card} />
        <Press scaleTo={0.88} disabled={value >= max} onPress={() => step(1)} accessibilityLabel={t.rhythm.later(label)} style={[s.step, value >= max && s.off]}><Icon name="plus" size={18} /></Press>
      </View>
    </View>
  );
}

export function IntervalPicker({ value, onChange }: { value: Interval; onChange: (v: Interval) => void }) {
  const t = useT();
  const lang = useLang();
  const slots = hourlySlots(value.every, value.from, value.to);
  const sentence = t.rhythm.perDay(slots.length);
  return (
    <View style={s.stack}>
      <Segmented options={(['2', '3', '4'] as const).map((n) => ({ value: n, label: t.rhythm.hours(Number(n)) }))} value={String(value.every) as '2' | '3' | '4'} onChange={(n) => onChange({ ...value, every: Number(n) })} />
      <Card gap={space.lg}>
        <View style={s.hours}>
          <Hour label={t.rhythm.from} value={value.from} min={5} max={value.to - value.every} onChange={(from) => onChange({ ...value, from })} />
          <Hour label={t.rhythm.to} value={value.to} min={value.from + value.every} max={23} onChange={(to) => onChange({ ...value, to })} />
        </View>
        <Divider />
        <Swap id={sentence}><Txt as="label">{sentence}</Txt></Swap>
        <View style={s.badges}>{slots.map((x) => <Badge key={x} label={formatTime(x, lang)} />)}</View>
      </Card>
    </View>
  );
}

const s = StyleSheet.create({
  stack: { gap: space.lg },
  hours: { flexDirection: 'row', gap: space.md },
  hour: { flex: 1, gap: space.xs },
  tile: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingHorizontal: 4, borderRadius: radius.md, backgroundColor: color.subtle },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
