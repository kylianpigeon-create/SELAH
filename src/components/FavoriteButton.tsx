import * as user from '@/database/user';
import type { Range } from '@/domain/types';
import { useT } from '@/i18n';
import { useData } from '@/services/hooks';
import { useApp } from '@/stores/app';
import { useToast } from './Toast';
import { HeartButton } from './ui';

function toggle(range: Range) {
  user.setFavorite(range, !user.isFavorite(range));
  useApp.getState().touch();
}

/** `undoable` : dans la liste des favoris, le verset disparaît aussitôt, on propose donc de revenir en arrière. */
export function FavoriteButton({ range, undoable = false }: { range: Range; undoable?: boolean }) {
  const t = useT();
  const show = useToast((x) => x.show);
  const on = useData(() => user.isFavorite(range), [range.start, range.end]);
  return <HeartButton on={on} label={on ? t.favorites.remove : t.favorites.add} onPress={() => {
        toggle(range);
        if (undoable && on) show({ text: t.favorites.removed, mark: 'check', action: { label: t.common.undo, run: () => toggle(range) } });
      }} />;
}
