import { chapterCoverage, progressTotals } from '@/domain/progress';
import { formatReference } from '@/domain/reference';
import { currentSlot, daysBetween, hourlySlots, nextSlot, readInterval } from '@/domain/schedule';
import { advanceCursor, choosePassage, type SelectionSource } from '@/domain/selection';
import { parseRangeKey, type PassageRef } from '@/domain/types';

const p = (id: string, start: number, end: number): PassageRef => ({ id, start, end });
const items = [p('a', 1037001, 1037011), p('b', 1037012, 1037036), p('c', 1039001, 1039023)];

const source = (over: Partial<SelectionSource> = {}): SelectionSource => ({
  cursor: null, pathId: 'joseph', nextGenerated: (from) => items.find((i) => i.end >= from) ?? null,
  nextChapter: (from) => [{ id: 1001, verses: 31 }, { id: 1002, verses: 25 }].find((c) => c.id * 1000 + c.verses >= from) ?? null,
  pathItems: () => items, readRanges: () => [], curated: () => items, proposedDaysAgo: () => new Map(), random: () => 0, ...over,
});
const picked = (c: ReturnType<typeof choosePassage>) => (c.kind === 'passage' ? c.passage.id ?? `${c.passage.start}-${c.passage.end}` : c.kind);

describe('choix du passage', () => {
  test('histoire : premier passage non lu, puis fin', () => {
    expect(picked(choosePassage('stories', source()))).toBe('a');
    expect(picked(choosePassage('stories', source({ readRanges: () => [items[0]] })))).toBe('b');
    expect(picked(choosePassage('stories', source({ readRanges: () => items })))).toBe('finished');
  });
  test('un chapitre entier lu couvre ses passages', () => {
    expect(picked(choosePassage('themes', source({ readRanges: () => [{ start: 1037000, end: 1037036 }] })))).toBe('c');
  });
  test("dans l'ordre : suit le curseur et recommence à la fin", () => {
    expect(picked(choosePassage('in_order', source({ cursor: 1037012 })))).toBe('b');
    expect(picked(choosePassage('in_order', source({ cursor: 66022022 })))).toBe('a');
  });
  test('un chapitre par jour', () => {
    expect(picked(choosePassage('chapter', source({ cursor: 1001032 })))).toBe('1002000-1002025');
  });
  test('au hasard : rien de proposé depuis moins de 60 jours, sinon le plus ancien', () => {
    expect(picked(choosePassage('random', source({ proposedDaysAgo: () => new Map([['a', 5]]) })))).toBe('b');
    expect(picked(choosePassage('random', source({ random: () => 0.999 })))).toBe('c');
    expect(picked(choosePassage('random', source({ proposedDaysAgo: () => new Map([['a', 5], ['b', 40], ['c', 12]]) })))).toBe('b');
  });
  test("le curseur n'avance que si le passage proposé est lu", () => {
    expect(advanceCursor(1037001, items[0], items[2])).toBe(1037001);
    expect(advanceCursor(1037001, items[0], items[0])).toBe(1037012);
  });
});

describe('progression', () => {
  const chapters = [{ id: 1001, verses: 31 }, { id: 1002, verses: 25 }, { id: 19003, verses: 8 }];
  test('ne compte pas deux fois les versets relus', () => {
    const coverage = chapterCoverage([{ start: 1001001, end: 1001020 }, { start: 1001001, end: 1001020 }], chapters);
    expect(coverage.get(1001)).toBe('partial');
  });
  test('un chapitre lu en deux fois est entier, le titre du psaume ne compte pas', () => {
    const coverage = chapterCoverage([{ start: 1001001, end: 1001013 }, { start: 1001014, end: 1001031 }, { start: 19003001, end: 19003008 }], chapters);
    expect([...coverage]).toEqual([[1001, 'full'], [19003, 'full']]);
  });
  test('une plage à cheval sur deux chapitres', () => {
    expect([...chapterCoverage([{ start: 1001030, end: 1002025 }], chapters)]).toEqual([[1001, 'partial'], [1002, 'full']]);
  });
  test('totaux', () => {
    expect(progressTotals([{ start: 1001001, end: 1001031 }, { start: 1001001, end: 1001031 }, { start: 19003001, end: 19003002 }], chapters)).toEqual({ passages: 2, chapters: 1, books: 2 });
  });
});

describe('créneaux', () => {
  const at = (h: number, m = 0) => new Date(2026, 11, 21, h, m);
  test('créneau en cours et suivant', () => {
    const slots = ['07:30', '21:00'];
    expect([at(6), at(7, 30), at(20, 59), at(21)].map((d) => currentSlot(slots, d))).toEqual([0, 0, 0, 1]);
    expect(nextSlot(slots, at(8))).toEqual({ time: '21:00', tomorrow: false });
    expect(nextSlot(slots, at(22))).toEqual({ time: '07:30', tomorrow: true });
  });
  test("intervalle converti en heures, et l'inverse", () => {
    const slots = hourlySlots(3, 8, 20);
    expect(slots).toEqual(['08:00', '11:00', '14:00', '17:00', '20:00']);
    expect(readInterval(slots)).toEqual({ every: 3, from: 8, to: 20 });
    expect(readInterval(['07:30', '12:30', '21:00'])).toBeNull();
  });
  test("le changement d'heure ne décale pas les jours", () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });
});

describe('références', () => {
  const luke = { bookCode: 'LUK', first: { chapter: 15, verse: 11 }, last: { chapter: 15, verse: 32 }, whole: false } as const;
  test('selon la langue', () => {
    expect(formatReference({ ...luke, lang: 'fr', bookName: 'Luc' })).toBe('Luc 15.11-32');
    expect(formatReference({ ...luke, lang: 'en', bookName: 'Luke' })).toBe('Luke 15:11-32');
  });
  test('chapitre entier et passage sur deux chapitres', () => {
    expect(formatReference({ lang: 'fr', bookCode: 'PSA', bookName: 'Psaumes', first: { chapter: 23, verse: 1 }, last: { chapter: 23, verse: 6 }, whole: true })).toBe('Psaume 23');
    expect(formatReference({ lang: 'fr', bookCode: 'LEV', bookName: 'Lévitique', first: { chapter: 5, verse: 20 }, last: { chapter: 6, verse: 23 }, whole: false })).toBe('Lévitique 5.20 à 6.23');
  });
  test('lien invalide refusé', () => {
    expect(parseRangeKey('42015011-42015032')).toEqual({ start: 42015011, end: 42015032 });
    for (const bad of ['', 'abc', '42015032-42015011', "1' OR 1=1", undefined]) expect(parseRangeKey(bad)).toBeNull();
  });
});
