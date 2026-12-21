import { Redirect, useLocalSearchParams } from 'expo-router';
import { passageAt, verses } from '@/database/content';
import { parseRangeKey } from '@/domain/types';
import { ReadingScreen } from '@/features/reading/ReadingScreen';

/** Ouvert depuis l'app ou par le lien du widget : selah://passage/42015011-42015032 */
export default function Route() {
  const { range, id } = useLocalSearchParams<{ range: string; id?: string }>();
  const parsed = parseRangeKey(range);
  if (!parsed || !verses(parsed, 'lsg1910').length) return <Redirect href="/" />;
  return <ReadingScreen passage={passageAt(parsed, id)} />;
}
