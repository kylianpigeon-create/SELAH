import { chapterRange, covers, type Chapter, type Mode, type PassageRef, type Range } from './types';

/** Ce que la sélection a besoin de lire. Fourni par les dépôts dans l'app, par des tableaux dans les tests. */
export type SelectionSource = {
  cursor: number | null;
  pathId: string | null;
  /** Premier passage « dans l'ordre » qui se termine à ce verset ou après. */
  nextGenerated: (fromVerse: number) => PassageRef | null;
  /** Premier chapitre qui se termine à ce verset ou après. */
  nextChapter: (fromVerse: number) => Chapter | null;
  pathItems: (pathId: string) => PassageRef[];
  readRanges: () => Range[];
  curated: () => PassageRef[];
  /** Dernière proposition de chaque passage, en jours écoulés. Absent = jamais proposé. */
  proposedDaysAgo: () => Map<string, number>;
  random: () => number;
};

export const RANDOM_REST_DAYS = 60;

/** `finished` : l'histoire ou le thème choisi est lu en entier, à la personne de choisir la suite. */
export type Choice = { kind: 'passage'; passage: PassageRef } | { kind: 'finished' };

export const isRead = (passage: Range, read: Range[]) => read.some((r) => covers(r, passage));

export function choosePassage(mode: Mode, src: SelectionSource): Choice {
  switch (mode) {
    case 'in_order': {
      const passage = src.nextGenerated(src.cursor ?? 0) ?? src.nextGenerated(0);
      return passage ? { kind: 'passage', passage } : { kind: 'finished' };
    }
    case 'chapter': {
      const chapter = src.nextChapter(src.cursor ?? 0) ?? src.nextChapter(0);
      return chapter ? { kind: 'passage', passage: { id: null, ...chapterRange(chapter) } } : { kind: 'finished' };
    }
    case 'random': {
      const all = src.curated();
      if (!all.length) return { kind: 'finished' };
      const ago = src.proposedDaysAgo();
      const age = (p: PassageRef) => ago.get(p.id ?? '') ?? Infinity;
      const rested = all.filter((p) => age(p) >= RANDOM_REST_DAYS);
      const passage = rested.length
        ? rested[Math.min(rested.length - 1, Math.floor(src.random() * rested.length))]
        : all.reduce((oldest, p) => (age(p) > age(oldest) ? p : oldest));
      return { kind: 'passage', passage };
    }
    case 'themes':
    case 'stories': {
      if (!src.pathId) return { kind: 'finished' };
      const read = src.readRanges();
      const passage = src.pathItems(src.pathId).find((p) => !isRead(p, read));
      return passage ? { kind: 'passage', passage } : { kind: 'finished' };
    }
  }
}

/** Le curseur n'avance que si la lecture couvre l'endroit où la personne en est. */
export function advanceCursor(cursor: number | null, proposed: Range, read: Range): number | null {
  return covers(read, proposed) ? read.end + 1 : cursor;
}
