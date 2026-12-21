import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { EmptyCard } from '@/components/EmptyCard';
import { describe, FavoriteButton, useOpenPassage } from '@/components/passage';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { isRead } from '@/domain/selection';
import { rangeKey } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { useData } from '@/services/hooks';
import { color, radius, shadow, space, type } from '@/theme';
import { Text } from 'react-native';

export function FavoritesScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const reduced = useReducedMotion();
  const open = useOpenPassage();
  const items = useData((x) => {
    const read = user.readings();
    return user.favorites().map((p) => ({ p, ...describe(p, x.translationId, lang), read: isRead(p, read), verse: content.verses(p, x.translationId).find((v) => v.verse > 0)?.text ?? '' }));
  }, [lang]);
  return (
    <Screen title={t.tabs.favorites} tabs>
      {items.length === 0 ? <EmptyCard title={t.favorites.emptyTitle} text={t.favorites.emptyText} action={t.favorites.emptyAction} onPress={() => router.navigate('/')} /> : null}
      {items.map(({ p, title, reference, hasTitle, read, verse }) => (
        <Animated.View key={rangeKey(p)} layout={reduced ? undefined : LinearTransition.springify().stiffness(520).damping(36).mass(0.85)} exiting={FadeOut.duration(200)} style={s.card}>
          <Press scaleTo={0.98} onPress={() => open(p)} accessibilityLabel={`${title}, ${reference}`} style={s.press}>
            <Text style={type.excerpt} numberOfLines={3}>{verse}</Text>
            <View style={s.texts}>
              <Txt as="detailStrong">{title}</Txt>
              <Txt as="detail" tint={color.secondary}>{[hasTitle ? reference : null, read ? t.favorites.read : t.favorites.unread].filter(Boolean).join(' · ')}</Txt>
            </View>
          </Press>
          <View style={s.heart}><FavoriteButton passage={p} undoable /></View>
        </Animated.View>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, ...shadow.card },
  press: { padding: space.lg, gap: space.sm },
  texts: { paddingRight: 56, minHeight: 44, justifyContent: 'center' },
  heart: { position: 'absolute', right: space.lg, bottom: space.lg },
});
