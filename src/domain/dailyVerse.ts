import { addDays, daysBetween } from './schedule';

const EPOCH = '2026-01-01';
/** Part des versets, les derniers lus, que le hasard laisse de côté. */
const REST = 0.7;

/** Verset du jour : un par date, dans l'ordre mélangé de la base. Le même dans l'app, le widget et le fond d'écran. */
export function verseOfDay(date: string, picks: readonly number[]): number {
  const n = picks.length;
  return picks[((daysBetween(EPOCH, date) % n) + n) % n];
}

export const versesFrom = (date: string, days: number, picks: readonly number[]) =>
  Array.from({ length: days }, (_, i) => ({ date: addDays(date, i), verse: verseOfDay(addDays(date, i), picks) }));

/** Un autre verset au hasard. `seen` : versets déjà lus, du plus récent au plus ancien. */
export function drawVerse(picks: readonly number[], seen: readonly number[], current: number, random: () => number): number {
  const recent = new Set(seen.filter((v) => picks.includes(v)).slice(0, Math.floor(picks.length * REST)));
  const rested = picks.filter((v) => v !== current && !recent.has(v));
  const from = rested.length ? rested : picks;
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))];
}
