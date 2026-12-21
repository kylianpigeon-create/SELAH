import type { Lang } from './types';

export type VerseAddress = { chapter: number; verse: number };
export type ReferenceInput = {
  lang: Lang;
  bookCode: string;
  bookName: string;
  first: VerseAddress;
  last: VerseAddress;
  /** La plage couvre un ou plusieurs chapitres entiers. */
  whole: boolean;
  /** Livre d'un seul chapitre (Jude, Philémon…). */
  singleChapter?: boolean;
};

/** « Luc 15.11-32 » en français, « Luke 15:11-32 » en anglais, « Psaume 23 » pour un chapitre entier. */
export function formatReference({ lang, bookCode, bookName, first, last, whole }: ReferenceInput): string {
  const name = bookCode === 'PSA' ? (lang === 'fr' ? 'Psaume' : 'Psalm') : bookName;
  const sep = lang === 'fr' ? '.' : ':';
  const to = lang === 'fr' ? ' à ' : ' to ';
  if (whole) return first.chapter === last.chapter ? `${name} ${first.chapter}` : `${name} ${first.chapter}${to}${last.chapter}`;
  const from = `${name} ${first.chapter}${sep}${Math.max(1, first.verse)}`;
  if (first.chapter !== last.chapter) return `${from}${to}${last.chapter}${sep}${last.verse}`;
  return first.verse === last.verse ? from : `${from}-${last.verse}`;
}

const WORDS_PER_MINUTE = 180;
export const readingMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE));
