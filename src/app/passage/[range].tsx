import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { verses } from '@/database/content';
import { isOneVerse, parseRangeKey } from '@/domain/types';
import { ReadingScreen } from '@/features/reading/ReadingScreen';
import { useVerse } from '@/stores/verse';

/** Ouvert depuis l'app ou par le lien du widget : selah://passage/19023001-19023001. Un verset seul s'affiche sur l'accueil. */
export default function Route() {
  const { range, verse } = useLocalSearchParams<{ range: string; verse?: string }>();
  const parsed = parseRangeKey(range);
  const known = !!parsed && verses(parsed, 'lsg1910').length > 0;
  const alone = known && isOneVerse(parsed) ? parsed.start : null;
  useEffect(() => {
    if (alone) useVerse.getState().open(alone);
  }, [alone]);
  if (!known || alone) return <Redirect href="/" />;
  return <ReadingScreen range={parsed} verse={verse ? Number(verse) : undefined} />;
}
