import { create } from 'zustand';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { drawVerse, verseOfDay } from '@/domain/dailyVerse';
import { localDate } from '@/domain/schedule';

type VerseStore = {
  /** Jour où `trail` a commencé : le lendemain, l'accueil revient au verset du jour. */
  date: string;
  /** Versets ouverts depuis le verset du jour. Vide : c'est lui qui est à l'écran. */
  trail: number[];
  open: (verse: number) => void;
  draw: () => void;
  back: () => void;
  today: () => void;
};

const todayDate = () => localDate(new Date());
const trailOf = (s: { date: string; trail: number[] }) => (s.date === todayDate() ? s.trail : []);

export const currentVerse = (s: { date: string; trail: number[] }) => {
  const trail = trailOf(s);
  return { verse: trail.length ? trail[trail.length - 1] : verseOfDay(todayDate(), content.picks()), daily: !trail.length };
};

export const useVerse = create<VerseStore>((set, get) => ({
  date: todayDate(),
  trail: [],
  open: (verse) => {
    if (currentVerse(get()).verse !== verse) set({ date: todayDate(), trail: [...trailOf(get()), verse] });
  },
  draw: () => get().open(drawVerse(content.picks(), user.seenVerses(), currentVerse(get()).verse, Math.random)),
  back: () => set({ date: todayDate(), trail: trailOf(get()).slice(0, -1) }),
  today: () => set({ date: todayDate(), trail: [] }),
}));
