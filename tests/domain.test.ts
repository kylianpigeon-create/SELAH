import { FAMILIES, familyOf } from '@/domain/families';
import { formatReference } from '@/domain/reference';
import { parseRangeKey } from '@/domain/types';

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

test('tableau des livres : les 66, une seule fois, dans l’ordre', () => {
  const ids = FAMILIES.flatMap((f) => Array.from({ length: f.last - f.first + 1 }, (_, i) => f.first + i));
  expect(ids).toEqual(Array.from({ length: 66 }, (_, i) => i + 1));
  expect([1, 5, 6, 27, 28, 44, 66].map(familyOf)).toEqual(['law', 'law', 'history', 'major', 'minor', 'gospels', 'letters']);
});
