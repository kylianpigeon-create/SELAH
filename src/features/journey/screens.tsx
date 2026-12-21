import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { EmptyCard } from '@/components/EmptyCard';
import { PassageRow, PathProgressCard } from '@/components/passage';
import { Screen } from '@/components/Screen';
import { Button, Card, ListRow, Rows, SectionTitle, Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { progressTotals } from '@/domain/progress';
import { localDate } from '@/domain/schedule';
import { longDate, relativeDate, useLang, useT } from '@/i18n';
import { RollingValue } from '@/motion/RollingValue';
import { useData } from '@/services/hooks';
import { pathProgress } from '@/services/today';
import { color, space, type } from '@/theme';

export function JourneyScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const data = useData(() => {
    const readings = user.readings();
    const paths = user.enrollments().flatMap((e) => {
      const path = content.path(e.pathId, lang);
      return path ? [{ ...pathProgress(path), completedAt: e.completedAt }] : [];
    });
    return { readings, totals: progressTotals(readings, content.chapters()), current: paths.filter((p) => !p.completedAt && p.read > 0), done: paths.filter((p) => p.completedAt) };
  }, [lang]);
  if (!data.readings.length) {
    return <Screen title={t.tabs.journey} tabs><EmptyCard title={t.journey.emptyTitle} text={t.journey.emptyText} action={t.journey.emptyAction} onPress={() => router.navigate('/')} /></Screen>;
  }
  const totals = (['passages', 'chapters', 'books'] as const).map((k) => ({ k, value: data.totals[k], label: t.journey[k](data.totals[k]) }));
  return (
    <Screen title={t.tabs.journey} tabs>
      <Card>
        <View style={s.totals}>
          {totals.map(({ k, value, label }) => (
            <View key={k} style={s.total} accessible accessibilityLabel={`${value} ${label}`}>
              <RollingValue value={String(value)} style={type.display} />
              <Txt as="detail" tint={color.secondary}>{label}</Txt>
            </View>
          ))}
        </View>
      </Card>
      {data.current.length ? <SectionTitle>{t.journey.current}</SectionTitle> : null}
      {data.current.length ? <View style={s.stack}>{data.current.map((p) => <PathProgressCard key={p.path.id} progress={p} onPress={() => router.push(`/discover/path/${p.path.id}`)} />)}</View> : null}
      {data.done.length ? <SectionTitle>{t.journey.done}</SectionTitle> : null}
      {data.done.length ? <Rows>{data.done.map((p) => <ListRow key={p.path.id} title={p.path.title} detail={`${t.common.passages(p.path.count)} · ${t.journey.completed(relativeDate(localDate(new Date(p.completedAt!)), lang))}`} onPress={() => router.push(`/discover/path/${p.path.id}`)} />)}</Rows> : null}
      <SectionTitle>{t.journey.recent}</SectionTitle>
      <Rows>{data.readings.slice(0, 3).map((r) => <PassageRow key={r.readAt} passage={r} note={relativeDate(r.localDate, lang)} />)}</Rows>
      {data.readings.length > 3 ? <Button kind="outline" label={t.journey.all} onPress={() => router.push('/journey/history')} /> : null}
    </Screen>
  );
}

export function HistoryScreen() {
  const t = useT();
  const lang = useLang();
  const days = useData(() => {
    const groups = new Map<string, user.Reading[]>();
    for (const r of user.readings()) groups.set(r.localDate, [...(groups.get(r.localDate) ?? []), r]);
    return [...groups];
  });
  return (
    <Screen title={t.journey.history} back tabs>
      {days.map(([date, list]) => (
        <View key={date} style={s.day}>
          <SectionTitle>{longDate(date, lang)}</SectionTitle>
          <Rows>{list.map((r) => <PassageRow key={r.readAt} passage={r} />)}</Rows>
        </View>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({ totals: { flexDirection: 'row', gap: space.md }, total: { flex: 1, gap: 2 }, stack: { gap: 10 }, day: { gap: space.md } });
