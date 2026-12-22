import { useLocalSearchParams } from 'expo-router';
import { ChapterScreen } from '@/features/reading/ReadingScreen';

export default function Route() {
  const { book, chapter } = useLocalSearchParams<{ book: string; chapter: string }>();
  return <ChapterScreen book={Number(book)} chapter={Number(chapter)} />;
}
