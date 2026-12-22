import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { EmptyCard } from '@/components/EmptyCard';
import { FavoriteButton } from '@/components/FavoriteButton';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { isOneVerse, rangeKey, type Range } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { useData } from '@/services/hooks';
import { useVerse } from '@/stores/verse';
import { color, radius, shadow, space, type } from '@/theme';

export function FavoritesScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const reduced = useReducedMotion();
  const items = useData((x) => user.favorites().map((range) => ({ range, reference: content.reference(range, x.translationId, lang), text: content.verseText(range.start, x.translationId) })), [lang]);
  // Les favoris gardés avant la version « un verset » peuvent couvrir tout un passage.
  const open = (range: Range) => {
    if (!isOneVerse(range)) return router.push({ pathname: '/passage/[range]', params: { range: rangeKey(range) } });
    useVerse.getState().open(range.start);
    router.navigate('/');
  };
  return (
    <Screen title={t.tabs.favorites} tabs>
      {items.length === 0 ? <EmptyCard title={t.favorites.emptyTitle} text={t.favorites.emptyText} action={t.favorites.emptyAction} onPress={() => router.navigate('/')} /> : null}
      {items.map(({ range, reference, text }) => (
        <Animated.View key={rangeKey(range)} layout={reduced ? undefined : LinearTransition.springify().stiffness(520).damping(36).mass(0.85)} exiting={FadeOut.duration(200)} style={s.card}>
          <Press scaleTo={0.98} onPress={() => open(range)} accessibilityLabel={`${reference}. ${text}`} style={s.press}>
            <Text style={type.excerpt} numberOfLines={isOneVerse(range) ? undefined : 3}>{text}</Text>
            <View style={s.reference}><Txt as="detailStrong">{reference}</Txt></View>
          </Press>
          <View style={s.heart}><FavoriteButton range={range} undoable /></View>
        </Animated.View>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, ...shadow.card },
  press: { padding: space.lg, gap: space.sm },
  reference: { paddingRight: 56, minHeight: 44, justifyContent: 'center' },
  heart: { position: 'absolute', right: space.lg, bottom: space.lg },
});
