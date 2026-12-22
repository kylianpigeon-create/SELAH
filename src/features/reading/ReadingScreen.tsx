import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BibleText } from '@/components/BibleText';
import { FavoriteButton } from '@/components/FavoriteButton';
import { Button, IconButton, Txt } from '@/components/ui';
import * as content from '@/database/content';
import { formatReference } from '@/domain/reference';
import { oneVerse, rangeKey, type Range } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { Presence } from '@/motion/Swap';
import { useData } from '@/services/hooks';
import { useApp } from '@/stores/app';
import { color, radius, shadow, space, TAB_BAR_HEIGHT } from '@/theme';

/** Place laissée sous le texte pour que la barre du verset choisi ne cache pas la fin. */
const PICKED_ROOM = 88;

type Props = {
  title: string;
  rows: content.VerseRow[];
  /** Verset d'où l'on vient : il garde sa couleur, le reste est en retrait. */
  verse?: number;
  /** La barre d'onglets est à l'écran. */
  tabs?: boolean;
  next?: { label: string; onPress: () => void };
};

/** Texte continu. Toucher un verset le surligne et propose d'en faire une image. */
function Reader({ title, rows, verse, tabs, next }: Props) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const translationId = useApp((x) => x.settings.translationId);
  const translation = content.translations().find((x) => x.id === translationId)?.name;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const bible = useRef(0);
  const [picked, setPicked] = useState<number | null>(null);
  const bottom = Math.max(insets.bottom, space.lg) + (tabs ? TAB_BAR_HEIGHT + space.md : 0);
  const pick = (id: number) => {
    Haptics.selectionAsync().catch(() => {});
    setPicked((now) => (now === id ? null : id));
  };
  return (
    <View style={s.root}>
      <View style={[s.bar, { paddingTop: insets.top + space.xs }]}>
        <IconButton icon="back" label={t.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Txt as="card" accessibilityRole="header" numberOfLines={1} style={s.grow}>{title}</Txt>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={[s.content, { paddingBottom: bottom + PICKED_ROOM }]}>
        <Txt as="detail" tint={color.secondary}>{t.verse.pick}</Txt>
        <View onLayout={(e) => { bible.current = e.nativeEvent.layout.y; }}>
          <BibleText rows={rows} label={t.verse.bibleText(title)} picked={picked} onPick={pick} focus={verse} onFocus={(y) => requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, bible.current + y - 120), animated: false }))} />
        </View>
        <Txt as="detail" tint={color.secondary}>{translation}</Txt>
        {next ? <Button kind="outline" label={next.label} onPress={next.onPress} /> : null}
      </ScrollView>
      <View style={[s.dock, { bottom }]} pointerEvents="box-none">
        <Presence visible={picked !== null} enter={{ y: 18, scale: 0.96, blur: 3 }} exit={{ y: 12, scale: 0.96, blur: 3 }} style={s.presence}>
          {picked !== null ? (
            <View style={s.picked}>
              <Txt as="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={s.grow}>{content.reference(oneVerse(picked), translationId, lang)}</Txt>
              <FavoriteButton range={oneVerse(picked)} />
              <Button label={t.verse.share} onPress={() => router.push({ pathname: '/share/[range]', params: { range: rangeKey(oneVerse(picked)) } })} style={s.share} />
            </View>
          ) : null}
        </Presence>
      </View>
    </View>
  );
}

/** Un chapitre entier, depuis Découvrir. */
export function ChapterScreen({ book, chapter }: { book: number; chapter: number }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const found = content.book(book, lang);
  const { rows, chapters } = useData((x) => ({ rows: content.chapterVerses(book, chapter, x.translationId), chapters: content.printedChapters(book, x.translationId) }), [book, chapter]);
  const at = { chapter, verse: 1 };
  const title = !found ? t.tabs.discover : chapters.length === 1 ? found.name : formatReference({ lang, bookCode: found.code, bookName: found.name, first: at, last: at, whole: true });
  const next = chapters.includes(chapter + 1)
    ? { label: t.discover.chapter(chapter + 1), onPress: () => router.replace({ pathname: '/discover/[book]/[chapter]', params: { book: String(book), chapter: String(chapter + 1) } }) }
    : undefined;
  return <Reader key={`${book}-${chapter}`} title={title} rows={rows} tabs next={next} />;
}

/** Ce qui entoure un verset, depuis « Lire autour ». */
export function PassageScreen({ range, verse }: { range: Range; verse?: number }) {
  const lang = useLang();
  const d = useData((x) => ({ rows: content.verses(range, x.translationId), title: content.reference(range, x.translationId, lang) }), [range.start, range.end, lang]);
  return <Reader title={d.title} rows={d.rows} verse={verse} />;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.canvas },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.sm, backgroundColor: color.canvas },
  grow: { flex: 1 },
  content: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.lg, maxWidth: 640, width: '100%', alignSelf: 'center' },
  dock: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  presence: { width: '100%', maxWidth: 608 },
  picked: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: 10, paddingLeft: space.lg, backgroundColor: color.surface, borderRadius: radius.full, borderWidth: 1, borderColor: color.hairline, ...shadow.elevated },
  share: { minHeight: 44, paddingHorizontal: space.lg, paddingVertical: space.sm },
});
