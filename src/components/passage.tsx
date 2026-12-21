import { useToast } from './Toast';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import * as content from '@/database/content';
import { isFavorite } from '@/database/user';
import { readingMinutes } from '@/domain/reference';
import { rangeKey, type PassageRef } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { useData } from '@/services/hooks';
import { toggleFavorite, type PathProgress } from '@/services/today';
import { space } from '@/theme';
import { Card, HeartButton, ListRow, PressCard, ProgressBar, Txt } from './ui';

/** Titre, référence et durée d'un passage dans la langue et la traduction choisies. */
export function describe(p: PassageRef, translationId: string, lang: 'fr' | 'en') {
  const reference = content.reference(p, translationId, lang);
  const title = content.passageTitle(p.id, lang);
  return { reference, title: title ?? reference, hasTitle: !!title };
}

export const passageMinutes = (p: PassageRef, translationId: string) => readingMinutes(content.verses(p, translationId).map((v) => v.text).join(' '));

export function useOpenPassage() {
  const router = useRouter();
  return (p: PassageRef) => router.push({ pathname: '/passage/[range]', params: { range: rangeKey(p), ...(p.id ? { id: p.id } : null) } });
}

export function PassageRow({ passage, note }: { passage: PassageRef; note?: string }) {
  const lang = useLang();
  const open = useOpenPassage();
  const d = useData((s) => describe(passage, s.translationId, lang), [passage.start, passage.end, passage.id, lang]);
  return <ListRow title={d.title} detail={[d.hasTitle ? d.reference : null, note].filter(Boolean).join(' · ')} onPress={() => open(passage)} />;
}

/** `undoable` : dans la liste des favoris, le passage disparaît aussitôt, on propose donc de revenir en arrière. */
export function FavoriteButton({ passage, undoable = false }: { passage: PassageRef; undoable?: boolean }) {
  const t = useT();
  const show = useToast((x) => x.show);
  const on = useData(() => isFavorite(passage), [passage.start, passage.end]);
  return <HeartButton on={on} label={on ? t.today.unfav : t.today.fav} onPress={() => {
        toggleFavorite(passage);
        if (undoable && on) show({ text: t.favorites.removed, mark: 'check', action: { label: t.common.undo, run: () => toggleFavorite(passage) } });
      }} />;
}

export function PathProgressCard({ progress, title, onPress }: { progress: PathProgress; title?: string; onPress?: () => void }) {
  const t = useT();
  const { path, read } = progress;
  const count = t.common.of(read, path.count);
  const body = (
    <View style={s.progress}>
      <View style={s.line}>
        <Txt as="label" style={s.grow}>{title ?? path.title}</Txt>
        <Txt as="detail" tint="#6B7280">{count}</Txt>
      </View>
      <ProgressBar value={read / path.count} label={`${title ?? path.title}, ${count}`} />
    </View>
  );
  return onPress ? <PressCard onPress={onPress} label={`${path.title}, ${count}`}>{body}</PressCard> : <Card>{body}</Card>;
}

const s = StyleSheet.create({ progress: { gap: space.md }, line: { flexDirection: 'row', alignItems: 'baseline', gap: space.md }, grow: { flex: 1 } });
