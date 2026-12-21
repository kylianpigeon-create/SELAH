import { addDays } from './schedule';
import { sameRange, type Range } from './types';

/** Place d'un verset du jour : le rang du verset dans son passage. */
export type DailyVerse = Range & { date: string; index: number };

/**
 * Versets des prochains jours, un par jour. Un passage commence par son premier verset ;
 * tant qu'il n'est pas remplacé, le verset suivant prend le relais le lendemain.
 * `kept` est le verset déjà affiché aujourd'hui : il ne change pas en cours de journée.
 */
export function dailyVerses(date: string, days: number, kept: DailyVerse | null, today: Range, next: Range | null, count: (r: Range) => number): DailyVerse[] {
  const first = kept ?? { date, start: today.start, end: today.end, index: 0 };
  const moves = !!next && !sameRange(next, first);
  const range = moves ? next : first;
  const total = Math.max(1, count(range));
  const from = moves ? 0 : first.index + 1;
  return [first, ...Array.from({ length: days - 1 }, (_, i) => ({ date: addDays(date, i + 1), start: range.start, end: range.end, index: (from + i) % total }))];
}
