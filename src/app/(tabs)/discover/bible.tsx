import { useLocalSearchParams } from 'expo-router';
import { BibleScreen } from '@/features/discover/screens';

export default function Route() {
  const { testament } = useLocalSearchParams<{ testament?: string }>();
  return <BibleScreen initial={testament === 'new' ? 'new' : 'old'} />;
}
