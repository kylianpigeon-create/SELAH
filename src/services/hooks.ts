import { useMemo } from 'react';
import { useApp } from '@/stores/app';
import type { Settings } from '@/database/user';

/** Lit SQLite pendant le rendu et relit après chaque écriture. */
export function useData<T>(read: (settings: Settings) => T, deps: readonly unknown[] = []): T {
  const revision = useApp((s) => s.revision);
  const settings = useApp((s) => s.settings);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => read(settings), [revision, settings, ...deps]);
}
