export type Lang = 'fr' | 'en';

/** Plage de versets canoniques (livre * 1 000 000 + chapitre * 1 000 + verset). */
export type Range = { start: number; end: number };
export type Chapter = { id: number; verses: number };

export const oneVerse = (id: number): Range => ({ start: id, end: id });
export const isOneVerse = (r: Range) => r.start === r.end;

export const bookOf = (verseId: number) => Math.floor(verseId / 1_000_000);
export const chapterIdOf = (verseId: number) => Math.floor(verseId / 1000);

export const rangeKey = (r: Range) => `${r.start}-${r.end}`;
export function parseRangeKey(key: string | undefined): Range | null {
  const m = /^(\d{7,8})-(\d{7,8})$/.exec(key ?? '');
  if (!m) return null;
  const range = { start: Number(m[1]), end: Number(m[2]) };
  return range.start <= range.end ? range : null;
}
