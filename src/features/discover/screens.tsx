import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Segmented } from '@/components/choices';
import { PassageRow, passageMinutes, PathProgressCard, useOpenPassage } from '@/components/passage';
import { Screen } from '@/components/Screen';
import { Button, Card, ListRow, PressCard, Rows, SectionTitle, Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { chapterCoverage } from '@/domain/progress';
import { isRead } from '@/domain/selection';
import { chapterRange } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { Swap } from '@/motion/Swap';
import { useData } from '@/services/hooks';
import { pathProgress, switchMode } from '@/services/today';
import { color, radius, shadow, space } from '@/theme';

export function DiscoverScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const all = useData(() => content.paths(lang).map(pathProgress), [lang]);
  return (
    <Screen title={t.tabs.discover} tabs>
      <SectionTitle>{t.discover.stories}</SectionTitle>
      <View style={s.stack}>
        {all.filter((p) => p.path.kind === 'story').map(({ path, read }) => (
          <PressCard key={path.id} onPress={() => router.push(`/discover/path/${path.id}`)} label={`${path.title}. ${path.description}`}>
            <Txt as="card">{path.title}</Txt>
            <Txt style={s.description}>{path.description}</Txt>
            <Txt as="detail" tint={color.secondary}>{[path.source, read ? t.common.of(read, path.count) : t.common.passages(path.count)].filter(Boolean).join(' · ')}</Txt>
          </PressCard>
        ))}
      </View>
      <SectionTitle>{t.discover.themes}</SectionTitle>
      <View style={s.chips}>
        {all.filter((p) => p.path.kind === 'theme').map(({ path, read }) => (
          <Press key={path.id} scaleTo={0.93} onPress={() => router.push(`/discover/path/${path.id}`)} accessibilityLabel={`${path.title}, ${t.common.of(read, path.count)}`} style={s.chip}>
            <Txt as="label">{path.title}</Txt>
            <Txt as="detail" tint={color.secondary}>{read ? t.common.of(read, path.count) : String(path.count)}</Txt>
          </Press>
        ))}
      </View>
      <SectionTitle>{t.discover.bible}</SectionTitle>
      <View style={s.pair}>
        {(['old', 'new'] as const).map((k) => (
          <PressCard key={k} style={s.grow} onPress={() => router.push({ pathname: '/discover/bible', params: { testament: k } })} label={`${t.discover[k]}, ${t.discover.books(k === 'old' ? 39 : 27)}`}>
            <Txt as="page">{t.discover.books(k === 'old' ? 39 : 27)}</Txt>
            <Txt as="detailStrong" style={s.description}>{t.discover[k]}</Txt>
            <Txt as="detail" tint={color.secondary}>{k === 'old' ? t.discover.oldDetail : t.discover.newDetail}</Txt>
          </PressCard>
        ))}
      </View>
    </Screen>
  );
}

export function BibleScreen({ initial }: { initial: 'old' | 'new' }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [testament, setTestament] = useState(initial);
  const books = content.books(lang).filter((b) => b.testament === testament);
  const sections = [...new Set(books.map((b) => b.section))];
  const side = testament === 'old' ? -1 : 1;
  return (
    <Screen title={t.discover.bible} back tabs>
      <Segmented options={[{ value: 'old', label: t.discover.old }, { value: 'new', label: t.discover.new }]} value={testament} onChange={setTestament} />
      <Swap id={testament} enter={{ x: side * 12, blur: 3 }} exit={{ x: side * -12, blur: 3 }} layerStyle={s.sections}>
        {sections.map((section) => (
          <View key={section} style={s.stackTight}>
            <SectionTitle>{t.discover.sections[section]}</SectionTitle>
            <Rows>{books.filter((b) => b.section === section).map((b) => <ListRow key={b.id} title={b.name} detail={b.summary} onPress={() => router.push(`/discover/book/${b.id}`)} />)}</Rows>
          </View>
        ))}
      </Swap>
    </Screen>
  );
}

const COLUMNS = 6;

export function BookScreen({ id }: { id: number }) {
  const t = useT();
  const lang = useLang();
  const open = useOpenPassage();
  const book = content.book(id, lang);
  const chapters = content.chapters().filter((c) => Math.floor(c.id / 1000) === id);
  const coverage = useData(() => chapterCoverage(user.readings(), chapters), [id]);
  if (!book) return <Screen back title={t.discover.bible} tabs>{null}</Screen>;
  const rows = Array.from({ length: Math.ceil(chapters.length / COLUMNS) }, (_, i) => chapters.slice(i * COLUMNS, (i + 1) * COLUMNS));
  return (
    <Screen title={book.name} back tabs>
      <Txt style={s.intro}>{`${book.summary}.`}</Txt>
      <SectionTitle>{t.discover.chapters(book.chapters)}</SectionTitle>
      <Card padding={10} gap={space.sm}>
        {rows.map((row, i) => (
          <View key={i} style={s.row}>
            {row.map((c) => {
              const n = c.id % 1000;
              const state = coverage.get(c.id) ?? 'none';
              return (
                <Press key={c.id} scaleTo={0.88} onPress={() => open(content.passageAt(chapterRange(c)))} accessibilityLabel={t.discover.chapter(n, state === 'full' ? t.discover.full : state === 'partial' ? t.discover.partial : '')} style={[s.cell, state === 'full' && s.full, state === 'partial' && s.partial]}>
                  <Txt as="detailStrong" tint={state === 'full' ? color.onInverse : color.text}>{String(n)}</Txt>
                </Press>
              );
            })}
            {Array.from({ length: COLUMNS - row.length }, (_, k) => <View key={`x${k}`} style={s.grow} />)}
          </View>
        ))}
      </Card>
      <View style={s.legend}>
        <View style={[s.swatch, s.full]} /><Txt as="detail" tint={color.secondary}>{t.discover.full}</Txt>
        <View style={[s.swatch, s.partial, s.legendGap]} /><Txt as="detail" tint={color.secondary}>{t.discover.partial}</Txt>
      </View>
    </Screen>
  );
}

export function PathScreen({ id }: { id: string }) {
  const t = useT();
  const lang = useLang();
  const open = useOpenPassage();
  const path = content.path(id, lang);
  const data = useData((x) => {
    if (!path) return null;
    const read = user.readings();
    const mode = path.kind === 'story' ? ('stories' as const) : ('themes' as const);
    return { progress: pathProgress(path), items: content.pathItems(id).map((p) => ({ p, read: isRead(p, read) })), mode, mine: x.mode === mode && user.modeState(mode).pathId === id, translationId: x.translationId };
  }, [id, lang]);
  if (!path || !data) return <Screen back title={t.tabs.discover} tabs>{null}</Screen>;
  const { progress, items, mode, mine, translationId } = data;
  return (
    <Screen title={path.title} back tabs>
      <Txt style={s.intro}>{path.description}</Txt>
      <PathProgressCard progress={progress} title={t.discover.progress} />
      <View style={s.stack}>
        <Button label={progress.next ? (progress.read ? t.discover.readNext : t.discover.readFirst) : t.discover.rereadAll} onPress={() => open(progress.next ?? items[0].p)} />
        {progress.next ? <Button kind="outline" checked={mine} disabled={mine} label={mine ? t.discover.isMine : t.discover.makeMine} onPress={() => switchMode(mode, id)} style={mine ? s.mine : undefined} /> : null}
      </View>
      <SectionTitle>{t.discover.passages}</SectionTitle>
      <Rows>{items.map(({ p, read }) => <PassageRow key={p.id} passage={p} note={read ? t.discover.read : t.common.minutes(passageMinutes(p, translationId))} />)}</Rows>
    </Screen>
  );
}

const s = StyleSheet.create({
  grow: { flex: 1 },
  stack: { gap: 10 },
  stackTight: { gap: space.md },
  sections: { gap: space.lg },
  description: { marginTop: 2 },
  intro: { paddingHorizontal: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.full, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.surface, ...shadow.pill },
  pair: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', gap: space.sm },
  cell: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: color.subtle, borderWidth: 1.5, borderColor: color.subtle },
  full: { backgroundColor: color.inverse, borderColor: color.inverse },
  partial: { backgroundColor: color.surface, borderColor: color.secondary, borderStyle: 'dashed' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm },
  legendGap: { marginLeft: space.sm },
  swatch: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5 },
  mine: { opacity: 1 },
});
