import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { Banner } from '@/components/Banner';
import { BibleText } from '@/components/BibleText';
import { EmptyCard } from '@/components/EmptyCard';
import { describe, FavoriteButton, passageMinutes, PassageRow, PathProgressCard, useOpenPassage } from '@/components/passage';
import { Screen } from '@/components/Screen';
import { useToast } from '@/components/Toast';
import { Badge, Button, Card, IconButton, Rows, SectionTitle, Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { nextSlot } from '@/domain/schedule';
import { bookOf, sameRange, type PassageRef } from '@/domain/types';
import { formatTime, relativeDate, useLang, useT } from '@/i18n';
import { Swap } from '@/motion/Swap';
import { useData } from '@/services/hooks';
import { getNext, getToday, markRead, pathProgress, type Today } from '@/services/today';
import { useApp } from '@/stores/app';
import { color, radius, space } from '@/theme';

export function useMarkRead() {
  const t = useT();
  const show = useToast((s) => s.show);
  return (p: PassageRef) => {
    const undo = markRead(p);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    show({ text: t.today.markedRead, mark: 'check', action: { label: t.common.undo, run: undo } });
  };
}

/** Assez de versets pour donner envie, coupés à l'affichage. */
function excerptOf(p: PassageRef, translationId: string) {
  const rows = content.verses(p, translationId).filter((v) => v.verse > 0);
  let length = 0;
  return rows.filter((r) => {
    const keep = length < 220;
    length += r.text.length;
    return keep;
  });
}

export function TodayScreen() {
  const t = useT();
  const router = useRouter();
  const reduced = useReducedMotion();
  const today = useData(() => getToday());
  const id = today.state === 'finished' ? 'finished' : `${today.key}:${today.read}`;
  return (
    <Screen title={t.tabs.index} tabs right={<IconButton icon="sliders" label={t.today.settings} onPress={() => router.push('/settings')} />}>
      <Swap id={id} enter={{ y: 8, scale: 0.98, blur: 4 }} exit={{ y: -8, scale: 0.98, blur: 4 }} motion="easeSmooth">
        {today.state === 'finished' ? <FinishedCard pathId={today.pathId} /> : <TodayCard today={today} />}
      </Swap>
      <Animated.View layout={reduced ? undefined : LinearTransition.duration(320)} style={s.sections}>
        <Position today={today} />
        <Recent today={today} />
      </Animated.View>
    </Screen>
  );
}

function FinishedCard({ pathId }: { pathId: string | null }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const path = content.path(pathId, lang);
  return <EmptyCard title={path ? t.today.finishedTitle(path.title) : t.today.finishedText} text={t.today.finishedText} action={t.today.finishedAction} onPress={() => router.push('/settings/mode')} />;
}

function TodayCard({ today }: { today: Extract<Today, { state: 'reading' }> }) {
  const t = useT();
  const lang = useLang();
  const settings = useApp((x) => x.settings);
  const open = useOpenPassage();
  const mark = useMarkRead();
  const { passage, read, mode } = today;
  const d = describe(passage, settings.translationId, lang);
  const place = content.pathOfPassage(passage.id, lang);
  const commentary = content.commentary(passage.id, lang);
  const curated = !!place;
  const next = nextSlot(settings.slotTimes, new Date());
  const meta = [d.hasTitle ? d.reference : null, read ? null : t.common.minutes(passageMinutes(passage, settings.translationId))].filter(Boolean).join(' · ');
  const keepReading = () => {
    const following = getNext();
    if (following) open(following);
  };
  return (
    <Card padding={10} gap={space.md}>
      {curated ? <Banner height={read ? 80 : 132} /> : null}
      <View style={[s.texts, !curated && s.first]}>
        <Txt as="detail" tint={color.secondary}>{place ? t.today.place(place.path.title, place.position, place.path.count) : t.modes[mode].title}</Txt>
        <Txt as="page" accessibilityRole="header">{d.title}</Txt>
        {meta ? <Txt as="detail" tint={color.secondary}>{meta}</Txt> : null}
      </View>
      {read ? (
        <>
          <View style={[s.texts, s.read]}>
            <Badge tone="success" label={t.today.readToday} />
            <Txt>{t.today.next(formatTime(next.time, lang), next.tomorrow)}</Txt>
          </View>
          <Button kind="secondary" label={t.today.reread} onPress={() => open(passage)} />
          <Button kind="ghost" label={t.today.keepReading} onPress={keepReading} />
        </>
      ) : (
        <>
          {commentary && settings.supportLevel !== 'essential' ? (
            <View style={s.before}>
              <Txt as="detailStrong">{t.today.before}</Txt>
              <Txt as="detail">{commentary.context}</Txt>
            </View>
          ) : null}
          <View style={s.texts}>
            <BibleText excerpt lines={curated ? 4 : 7} rows={excerptOf(passage, settings.translationId)} label={t.reading.bibleText(d.reference)} />
          </View>
          {!commentary && settings.supportLevel !== 'essential' ? <Txt as="detail" tint={color.secondary} style={s.texts}>{t.today.noCommentary}</Txt> : null}
          <Button label={t.today.read} onPress={() => open(passage)} />
          <View style={s.actions}>
            <Button kind="secondary" label={t.today.markRead} onPress={() => mark(passage)} style={s.grow} />
            <FavoriteButton passage={passage} />
          </View>
        </>
      )}
    </Card>
  );
}

function Position({ today }: { today: Today }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const place = useData((x) => {
    if (today.state === 'finished') return null;
    const path = x.mode === 'stories' || x.mode === 'themes' ? content.path(user.modeState(x.mode).pathId, lang) : null;
    if (path) return { progress: pathProgress(path) };
    if (x.mode === 'random') return { text: t.today.randomPosition(new Set(user.readings().map((r) => `${r.start}-${r.end}`)).size) };
    const bookId = bookOf(today.passage.start);
    return { text: x.mode === 'chapter' ? t.today.chapterPosition(content.reference(today.passage, x.translationId, lang)) : t.today.bookPosition(content.book(bookId, lang)?.name ?? '', bookId) };
  }, [today, lang]);
  if (!place) return null;
  return (
    <>
      <SectionTitle>{t.today.whereYouAre}</SectionTitle>
      {'progress' in place && place.progress ? <PathProgressCard progress={place.progress} onPress={() => router.push(`/discover/path/${place.progress.path.id}`)} /> : <Card><Txt>{place.text}</Txt></Card>}
    </>
  );
}

function Recent({ today }: { today: Today }) {
  const t = useT();
  const lang = useLang();
  const recent = useData(() => {
    const seen = new Set<string>();
    return user.readings().filter((r) => {
      const key = `${r.start}-${r.end}`;
      if (seen.has(key) || (today.state === 'reading' && sameRange(r, today.passage))) return false;
      seen.add(key);
      return true;
    }).slice(0, 2);
  }, [today]);
  if (!recent.length) return null;
  return (
    <>
      <SectionTitle>{t.today.recent}</SectionTitle>
      <Rows>{recent.map((r) => <PassageRow key={r.readAt} passage={r} note={t.today.readOn(relativeDate(r.localDate, lang))} />)}</Rows>
    </>
  );
}

const s = StyleSheet.create({
  sections: { gap: space.lg },
  texts: { paddingHorizontal: 6, gap: 2 },
  first: { paddingTop: 6 },
  read: { gap: space.sm, paddingBottom: space.xs },
  before: { backgroundColor: color.subtle, borderRadius: radius.md, padding: space.md, gap: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grow: { flex: 1 },
});
