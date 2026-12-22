import { useRouter } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BibleText } from '@/components/BibleText';
import { IconButton, Txt } from '@/components/ui';
import * as content from '@/database/content';
import type { Range } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { useData } from '@/services/hooks';
import { color, space } from '@/theme';

/** Ce qui entoure un verset. Le verset d'où l'on vient garde sa couleur, le reste est en retrait. */
export function ReadingScreen({ range, verse }: { range: Range; verse?: number }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const bible = useRef(0);
  const d = useData((x) => ({
    rows: content.verses(range, x.translationId),
    reference: content.reference(range, x.translationId, lang),
    translation: content.translations().find((y) => y.id === x.translationId)?.name ?? '',
  }), [range.start, range.end, lang]);
  return (
    <View style={s.root}>
      <View style={[s.bar, { paddingTop: insets.top + space.xs }]}>
        <IconButton icon="back" label={t.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Txt as="label" accessibilityRole="header" numberOfLines={1} style={s.grow}>{d.reference}</Txt>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, space.lg) + space.sm }]}>
        <View onLayout={(e) => { bible.current = e.nativeEvent.layout.y; }}>
          <BibleText rows={d.rows} label={t.verse.bibleText(d.reference)} focus={verse} onFocus={(y) => requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, bible.current + y - 120), animated: false }))} />
        </View>
        <Txt as="detail" tint={color.secondary}>{d.translation}</Txt>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.canvas },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.sm, backgroundColor: color.canvas },
  grow: { flex: 1 },
  content: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.lg, maxWidth: 640, width: '100%', alignSelf: 'center' },
});
