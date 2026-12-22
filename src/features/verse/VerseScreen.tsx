import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoriteButton } from '@/components/FavoriteButton';
import { Button, IconButton, Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { bookOf, oneVerse, rangeKey } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { Swap } from '@/motion/Swap';
import { useData } from '@/services/hooks';
import { currentVerse, useVerse } from '@/stores/verse';
import { color, space, TAB_BAR_HEIGHT, type } from '@/theme';

/** Un verset court s'écrit en grand, un long reste lisible sans défiler. */
const sizeOf = (text: string) => (text.length < 90 ? 30 : text.length < 170 ? 26 : text.length < 260 ? 22 : 19);

/** L'accueil : un seul verset, et un bouton pour en lire un autre. */
export function VerseScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const state = useVerse();
  const { verse, daily } = useData(() => currentVerse(state), [state.date, state.trail]);
  const range = oneVerse(verse);
  const { text, reference } = useData((x) => ({ text: content.verseText(verse, x.translationId), reference: content.reference(range, x.translationId, lang) }), [verse, lang]);
  const size = sizeOf(text);

  useEffect(() => {
    user.recordView(verse);
  }, [verse]);

  const another = () => {
    Haptics.selectionAsync().catch(() => {});
    state.draw();
  };
  const share = () => router.push({ pathname: '/share/[range]', params: { range: rangeKey(range) } });
  const readAround = () => {
    const wide = content.around(verse);
    if (wide) router.push({ pathname: '/passage/[range]', params: { range: rangeKey(wide), verse: String(verse) } });
  };

  return (
    <View style={[s.root, { paddingTop: insets.top + space.sm, paddingBottom: Math.max(insets.bottom, space.lg) + TAB_BAR_HEIGHT + space.lg }]}>
      <View style={s.header}>
        <Txt as="card" accessibilityRole="header" style={s.grow}>{daily ? t.verse.daily : t.verse.other}</Txt>
        <IconButton icon="sliders" label={t.settings.title} onPress={() => router.push('/settings')} />
      </View>
      <ScrollView style={s.grow} contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        <Swap id={verse} motion="easeSmooth" enter={{ y: 12, blur: 4 }} exit={{ y: -12, blur: 4 }} layerStyle={s.verse}>
          <Text selectable style={[type.verse, { fontSize: size, lineHeight: Math.round(size * 1.5) }]}>{text}</Text>
          <View>
            <Txt as="label">{reference}</Txt>
            <Txt as="detail" tint={color.secondary}>{content.book(bookOf(verse), lang)?.summary}</Txt>
          </View>
        </Swap>
      </ScrollView>
      <View style={s.actions}>
        <FavoriteButton range={range} />
        <IconButton icon="share" label={t.verse.share} onPress={share} />
        <Button kind="ghost" label={t.verse.around} onPress={readAround} style={s.around} />
      </View>
      <View style={s.actions}>
        {daily ? null : <IconButton icon="back" label={t.verse.previous} onPress={state.back} />}
        <Button label={t.verse.another} onPress={another} style={s.grow} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.canvas, paddingHorizontal: space.lg, gap: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48, paddingLeft: space.sm },
  grow: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center', paddingVertical: space.lg, paddingHorizontal: space.sm },
  verse: { gap: space.xl },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  around: { marginLeft: 'auto', paddingHorizontal: space.md },
});
