import { useLocalSearchParams } from 'expo-router';
import { BookScreen } from '@/features/discover/screens';

export default function Route() {
  return <BookScreen id={Number(useLocalSearchParams<{ id: string }>().id)} />;
}
