import { bookOf, chapterIdOf, type Chapter, type Range } from './types';

export type Coverage = 'none' | 'partial' | 'full';

/** Versets lus dans chaque chapitre, sans compter deux fois ce qui a été relu. */
export function chapterCoverage(ranges: Range[], chapters: Chapter[]): Map<number, Coverage> {
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const order = chapters.map((c) => c.id).sort((a, b) => a - b);
  const seen = new Map<number, Set<number>>();
  for (const r of ranges) {
    const last = chapterIdOf(r.end);
    for (let i = order.indexOf(chapterIdOf(r.start)); i >= 0 && i < order.length && order[i] <= last; i++) {
      const id = order[i];
      const verses = seen.get(id) ?? new Set<number>();
      const from = Math.max(r.start, id * 1000 + 1);
      const to = Math.min(r.end, id * 1000 + (byId.get(id)?.verses ?? 0));
      for (let v = from; v <= to; v++) verses.add(v);
      seen.set(id, verses);
    }
  }
  const result = new Map<number, Coverage>();
  for (const [id, verses] of seen) {
    if (verses.size) result.set(id, verses.size >= (byId.get(id)?.verses ?? Infinity) ? 'full' : 'partial');
  }
  return result;
}

export function progressTotals(ranges: Range[], chapters: Chapter[]) {
  const coverage = chapterCoverage(ranges, chapters);
  return {
    passages: new Set(ranges.map((r) => `${r.start}-${r.end}`)).size,
    chapters: [...coverage.values()].filter((c) => c === 'full').length,
    books: new Set(ranges.flatMap((r) => [bookOf(r.start), bookOf(r.end)])).size,
  };
}
