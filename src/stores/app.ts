import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { openContentDb, openUserDb } from '@/database/connection';
import { readSettings, writeSettings, type Settings } from '@/database/user';
import type { Lang } from '@/domain/types';

const phoneLang = (): Lang => (getLocales()[0]?.languageCode === 'fr' ? 'fr' : 'en');

const initial: Settings = {
  mode: 'stories', supportLevel: 'guided', appLang: phoneLang(), translationId: phoneLang() === 'fr' ? 'lsg1910' : 'web',
  slotTimes: ['07:30'], remindersEnabled: false, onboardedAt: null,
};

type AppStore = {
  status: 'loading' | 'ready' | 'error';
  settings: Settings;
  /** Change à chaque écriture dans user.db : les écrans relisent alors SQLite. */
  revision: number;
  load: () => Promise<void>;
  touch: () => void;
  update: (patch: Partial<Settings>) => void;
};

export const useApp = create<AppStore>((set, get) => ({
  status: 'loading',
  settings: initial,
  revision: 0,
  load: async () => {
    set({ status: 'loading' });
    try {
      openUserDb();
      set({ settings: readSettings(initial.appLang) });
      await openContentDb();
      set({ status: 'ready' });
    } catch (error) {
      console.error(error);
      set({ status: 'error' });
    }
  },
  touch: () => set({ revision: get().revision + 1 }),
  update: (patch) => {
    const settings = { ...get().settings, ...patch };
    writeSettings(settings);
    set({ settings, revision: get().revision + 1 });
  },
}));
