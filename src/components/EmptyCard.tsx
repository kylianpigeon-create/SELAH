import { StyleSheet } from 'react-native';
import { color, space } from '@/theme';
import { Button, Card, Txt } from './ui';

export function EmptyCard({ title, text, action, onPress }: { title: string; text: string; action: string; onPress: () => void }) {
  return (
    <Card gap={space.sm}>
      <Txt as="page" accessibilityRole="header">{title}</Txt>
      <Txt tint={color.secondary}>{text}</Txt>
      <Button label={action} onPress={onPress} style={s.action} />
    </Card>
  );
}
const s = StyleSheet.create({ action: { marginTop: space.sm } });
