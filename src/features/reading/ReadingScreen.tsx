import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native';
import { BibleText } from '@/components/BibleText';
import { describe, FavoriteButton, passageMinutes } from '@/components/passage';
import { Badge, Button, Card, Divider, IconButton, Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { localDate } from '@/domain/schedule';
import { bookOf, chapterIdOf, rangeKey, type PassageRef } from '@/domain/types';
import { relativeDate, useLang, useT } from '@/i18n';
import { Swap } from '@/motion/Swap';
import { useData } from '@/services/hooks';
import { useApp } from '@/stores/app';
import { color, space } from '@/theme';
import { useMarkRead } from '../today/TodayScreen';

const TOAST_ROOM = 72;

export function ReadingScreen({ passage }: { passage: PassageRef }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { translationId, supportLevel } = useApp((x) => x.settings);
  const mark = useMarkRead();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const justRead = useRef(false);
  const read = () => {
    justRead.current = true;
    mark(passage);
  };
  const translation = content.translations().find((x) => x.id === translationId);
  const d = describe(passage, translationId, lang);
  const rows = useData((x) => content.verses(passage, x.translationId), [passage.start, passage.end]);
  const place = content.pathOfPassage(passage.id, lang);
  const commentary = supportLevel === 'essential' ? null : content.commentary(passage.id, lang);
  const last = useData(() => user.lastReading(passage), [passage.start, passage.end]);
  const [openedRead] = useState(() => !!last);
  const chapterTitle = content.reference({ start: chapterIdOf(passage.start) * 1000 + 1, end: chapterIdOf(passage.start) * 1000 + (content.chapters().find((c) => c.id === chapterIdOf(passage.start))?.verses ?? 1) }, translationId, lang);

  useEffect(() => {
    user.recordView(passage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passage.start, passage.end]);

  const share = () => router.push({ pathname: '/share/[range]', params: { range: rangeKey(passage), ...(passage.id ? { id: passage.id } : null) } });

  const readToday = last?.localDate === localDate(new Date());
  const caption = `${d.reference}, ${translation?.name ?? ''}`;
  const parts = commentary
    ? [
        { title: place?.path.kind === 'theme' ? t.reading.explanationTheme : t.reading.explanation, text: commentary.explanation },
        { title: t.reading.key, text: commentary.key },
        ...(supportLevel === 'deep' ? [{ title: t.reading.history, text: commentary.history }, { title: t.reading.theology, text: commentary.theology }] : []),
      ].filter((p): p is { title: string; text: string } => !!p.text)
    : [];

  return (
    <View style={s.root}>
      <View style={[s.bar, { paddingTop: insets.top + space.xs }]}>
        <IconButton icon="back" label={t.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Txt as="label" numberOfLines={1} style={s.grow}>{chapterTitle}</Txt>
        <FavoriteButton passage={passage} />
        <IconButton icon="share" label={t.reading.share} onPress={share} />
      </View>
      <ScrollView
        ref={scroll}
        // La place du message « Marqué comme lu », pour qu'il ne recouvre pas le bouton « Retour ».
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, space.lg) + space.sm + (readToday ? TOAST_ROOM : 0) }]}
        onContentSizeChange={() => {
          if (!justRead.current || !readToday) return;
          justRead.current = false;
          scroll.current?.scrollToEnd({ animated: true });
        }}
      >
        <View style={s.heading}>
          {place ? <Txt as="detail" tint={color.secondary}>{t.today.place(place.path.title, place.position, place.path.count)}</Txt> : null}
          <Txt as="page" accessibilityRole="header">{d.title}</Txt>
          <Txt as="detail" tint={color.secondary}>{[d.hasTitle ? d.reference : null, t.common.minutes(passageMinutes(passage, translationId))].filter(Boolean).join(' · ')}</Txt>
        </View>
        {commentary ? (
          <Card gap={space.xs}>
            <Txt as="label">{t.today.before}</Txt>
            <Txt>{commentary.context}</Txt>
          </Card>
        ) : null}
        <View style={s.bible}>
          <BibleText rows={rows} label={t.reading.bibleText(d.reference)} />
          <Txt as="detail" tint={color.secondary}>{caption}</Txt>
        </View>
        {commentary ? (
          <Card gap={space.md}>
            <View style={s.commentaryHead}>
              <Txt as="page" accessibilityRole="header">{t.reading.commentary}</Txt>
              <Txt as="detail" tint={color.secondary}>{t.reading.notice}</Txt>
            </View>
            {parts.map((p) => (
              <View key={p.title} style={s.part}>
                <Divider />
                <Txt as="label" accessibilityRole="header" style={s.partTitle}>{p.title}</Txt>
                <Txt>{p.text}</Txt>
              </View>
            ))}
            <Divider />
            <Txt as="detail" tint={color.secondary}>{commentary.reviewer ? t.reading.reviewed(commentary.reviewer) : t.reading.draft}</Txt>
          </Card>
        ) : supportLevel !== 'essential' ? (
          <Txt as="detail" tint={color.secondary} style={s.bibleNote}>{t.today.noCommentary}</Txt>
        ) : null}
        <Swap id={last ? last.readAt : 'unread'} layerStyle={s.done} motion="easeSmooth" enter={{ y: 8, blur: 3 }} exit={{ y: -8, blur: 3 }}>
          {last ? (
            <>
              <Badge tone="success" label={t.reading.readOn(relativeDate(last.localDate, lang))} />
              {openedRead && !readToday ? <Button kind="outline" label={t.reading.again} onPress={read} /> : null}
              {readToday ? <Button kind="outline" label={t.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
            </>
          ) : (
            <Button label={t.today.markRead} onPress={read} />
          )}
        </Swap>
      </ScrollView>
    </View>
  );
}

export const isKnownBook = (verseId: number) => bookOf(verseId) >= 1 && bookOf(verseId) <= 66;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.canvas },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingBottom: space.sm, backgroundColor: color.canvas },
  grow: { flex: 1, marginLeft: space.xs },
  content: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.lg, maxWidth: 640, width: '100%', alignSelf: 'center' },
  heading: { gap: 2, paddingHorizontal: space.sm },
  bible: { gap: space.md, paddingHorizontal: space.sm },
  bibleNote: { paddingHorizontal: space.sm },
  commentaryHead: { gap: 2 },
  part: { gap: space.xs },
  partTitle: { paddingTop: space.sm },
  done: { gap: space.md },
});
