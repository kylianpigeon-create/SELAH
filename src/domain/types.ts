export const MODES = ['stories', 'themes', 'in_order', 'chapter', 'random'] as const;
export type Mode = (typeof MODES)[number];

export const SUPPORT_LEVELS = ['essential', 'guided', 'deep'] as const;
export type SupportLevel = (typeof SUPPORT_LEVELS)[number];

export type Lang = 'fr' | 'en';

/** Plage de versets canoniques (livre * 1 000 000 + chapitre * 1 000 + verset). */
export type Range = { start: number; end: number };
export type PassageRef = Range & { id: string | null };
export type Chapter = { id: number; verses: number };

export const sameRange = (a: Range, b: Range) => a.start === b.start && a.end === b.end;
export const covers = (outer: Range, inner: Range) => outer.start <= inner.start && outer.end >= inner.end;

export const bookOf = (verseId: number) => Math.floor(verseId / 1_000_000);
export const chapterIdOf = (verseId: number) => Math.floor(verseId / 1000);
export const chapterRange = (c: Chapter): Range => ({ start: c.id * 1000, end: c.id * 1000 + c.verses });

export const rangeKey = (r: Range) => `${r.start}-${r.end}`;
export function parseRangeKey(key: string | undefined): Range | null {
  const m = /^(\d{7,8})-(\d{7,8})$/.exec(key ?? '');
  if (!m) return null;
  const range = { start: Number(m[1]), end: Number(m[2]) };
  return range.start <= range.end ? range : null;
}
