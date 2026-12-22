import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/ui';
import * as content from '@/database/content';
import { FAMILIES, familyOf } from '@/domain/families';
import { formatReference } from '@/domain/reference';
import { useLang, useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { useData } from '@/services/hooks';
import { useVerse } from '@/stores/verse';
import { color, family, radius, space } from '@/theme';

/** Avec un texte agrandi, les cases s'élargissent au lieu de couper les noms. */
function useColumns(normal: number) {
  const { fontScale } = useWindowDimensions();
  return fontScale > 1.6 ? Math.ceil(normal / 2) : fontScale > 1.2 ? normal - 1 : normal;
}

function Grid<T>({ items, columns, render }: { items: T[]; columns: number; render: (item: T) => ReactNode }) {
  const rows = Array.from({ length: Math.ceil(items.length / columns) }, (_, i) => items.slice(i * columns, (i + 1) * columns));
  return (
    <View style={s.grid}>
      {rows.map((row, i) => (
        <View key={i} style={s.row}>
          {row.map((item, k) => <View key={k} style={s.slot}>{render(item)}</View>)}
          {Array.from({ length: columns - row.length }, (_, k) => <View key={`vide${k}`} style={s.slot} />)}
        </View>
      ))}
    </View>
  );
}

/** Les 66 livres rangés comme un tableau périodique : numéro d'ordre, abréviation, nom, une teinte par famille. */
export function BooksScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const columns = useColumns(5);
  const books = content.books(lang);
  return (
    <Screen title={t.tabs.discover} tabs>
      {FAMILIES.map((f) => (
        <View key={f.id} style={s.family}>
          {f.id === 'law' || f.id === 'gospels' ? (
            <View style={f.id === 'gospels' ? s.testament : null}>
              <Txt as="card" accessibilityRole="header">{f.id === 'law' ? t.discover.old : t.discover.new}</Txt>
              <Txt as="detail" tint={color.secondary}>{f.id === 'law' ? t.discover.oldDetail : t.discover.newDetail}</Txt>
            </View>
          ) : null}
          <Txt as="detailStrong">{t.discover.families[f.id]}</Txt>
          <Grid
            items={books.slice(f.first - 1, f.last)}
            columns={columns}
            render={(b) => (
              <Press scaleTo={0.92} onPress={() => router.push({ pathname: '/discover/[book]', params: { book: String(b.id) } })} accessibilityLabel={`${b.name}. ${b.summary}`} style={[s.book, { backgroundColor: family[f.id] }]}>
                <Txt as="micro" style={s.number}>{String(b.id)}</Txt>
                <Txt as="card" numberOfLines={1} style={s.symbol}>{b.abbr}</Txt>
                {/* Le chiffre est déjà dans l'abréviation : « Corinthiens » suffit sous « 1 Co ». */}
                <Txt as="micro" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={s.name}>{b.name.replace(/^\d /, '')}</Txt>
              </Press>
            )}
          />
        </View>
      ))}
    </Screen>
  );
}

function Numbers({ items, tint, label, onPick }: { items: number[]; tint: string; label: (n: number) => string; onPick: (n: number) => void }) {
  return (
    <Grid
      items={items}
      columns={useColumns(6)}
      render={(n) => (
        <Press scaleTo={0.9} onPress={() => onPick(n)} accessibilityLabel={label(n)} style={[s.cell, { backgroundColor: tint }]}>
          <Txt as="label">{String(n)}</Txt>
        </Press>
      )}
    />
  );
}

export function ChaptersScreen({ id }: { id: number }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const book = content.book(id, lang);
  const chapters = useData((x) => content.printedChapters(id, x.translationId), [id]);
  // Cinq livres n'ont qu'un chapitre : on passe tout de suite aux versets.
  if (chapters.length === 1) return <VersesScreen id={id} chapter={chapters[0]} />;
  return (
    <Screen title={book?.name ?? t.tabs.discover} back tabs>
      <View style={s.intro}>
        <Txt tint={color.secondary}>{book?.summary}</Txt>
        <Txt as="card" accessibilityRole="header">{t.discover.chapters}</Txt>
      </View>
      <Numbers items={chapters} tint={family[familyOf(id)]} label={t.discover.chapter} onPick={(n) => router.push({ pathname: '/discover/[book]/[chapter]', params: { book: String(id), chapter: String(n) } })} />
    </Screen>
  );
}

export function VersesScreen({ id, chapter }: { id: number; chapter: number }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const book = content.book(id, lang);
  const { verses, single } = useData((x) => ({ verses: content.printedVerses(id, chapter, x.translationId), single: content.printedChapters(id, x.translationId).length === 1 }), [id, chapter]);
  const title = book && (single ? book.name : formatReference({ lang, bookCode: book.code, bookName: book.name, first: { chapter, verse: 1 }, last: { chapter, verse: 1 }, whole: true }));
  const pick = (n: number) => {
    const found = verses.find((v) => v.n === n);
    if (!found) return;
    Haptics.selectionAsync().catch(() => {});
    useVerse.getState().open(found.id);
    router.navigate('/');
  };
  return (
    <Screen title={title ?? t.tabs.discover} back tabs>
      <View style={s.intro}>
        <Txt as="card" accessibilityRole="header">{t.discover.verses}</Txt>
      </View>
      <Numbers items={verses.map((v) => v.n)} tint={family[familyOf(id)]} label={t.discover.verse} onPick={pick} />
    </Screen>
  );
}

const GAP = 6;
const s = StyleSheet.create({
  slot: { flex: 1 },
  grid: { gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
  family: { gap: space.sm },
  testament: { paddingTop: space.lg },
  intro: { gap: space.md },
  book: { minHeight: 72, borderRadius: radius.md, paddingHorizontal: 2, paddingVertical: 6 },
  number: { fontSize: 10, lineHeight: 13, paddingLeft: 5 },
  symbol: { flexGrow: 1, fontSize: 20, lineHeight: 26, textAlign: 'center' },
  name: { fontSize: 11, lineHeight: 15, letterSpacing: -0.2, textAlign: 'center' },
  cell: { minHeight: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
