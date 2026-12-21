import { useLocalSearchParams } from 'expo-router';
import { PathScreen } from '@/features/discover/screens';

export default function Route() {
  return <PathScreen id={useLocalSearchParams<{ id: string }>().id} />;
}
