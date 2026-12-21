import { Redirect, useLocalSearchParams } from 'expo-router';
import { passageAt, verses } from '@/database/content';
import { parseRangeKey } from '@/domain/types';
import { ShareScreen } from '@/features/share/ShareScreen';

export default function Route() {
  const { range, id } = useLocalSearchParams<{ range: string; id?: string }>();
  const parsed = parseRangeKey(range);
  if (!parsed || !verses(parsed, 'lsg1910').length) return <Redirect href="/" />;
  return <ShareScreen passage={passageAt(parsed, id)} />;
}
