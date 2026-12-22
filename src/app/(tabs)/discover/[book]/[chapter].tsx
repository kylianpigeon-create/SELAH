import { useLocalSearchParams } from 'expo-router';
import { VersesScreen } from '@/features/discover/screens';

export default function Route() {
  const { book, chapter } = useLocalSearchParams<{ book: string; chapter: string }>();
  return <VersesScreen id={Number(book)} chapter={Number(chapter)} />;
}
