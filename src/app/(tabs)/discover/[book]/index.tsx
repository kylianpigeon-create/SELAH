import { useLocalSearchParams } from 'expo-router';
import { ChaptersScreen } from '@/features/discover/screens';

export default function Route() {
  return <ChaptersScreen id={Number(useLocalSearchParams<{ book: string }>().book)} />;
}
