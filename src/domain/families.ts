export type Family = 'law' | 'history' | 'poetry' | 'major' | 'minor' | 'gospels' | 'letters';

/** Familles de livres, dans l'ordre de la Bible. Sur cinq colonnes, quatre d'entre elles remplissent exactement une ligne. */
export const FAMILIES: { id: Family; first: number; last: number }[] = [
  { id: 'law', first: 1, last: 5 },
  { id: 'history', first: 6, last: 17 },
  { id: 'poetry', first: 18, last: 22 },
  { id: 'major', first: 23, last: 27 },
  { id: 'minor', first: 28, last: 39 },
  { id: 'gospels', first: 40, last: 44 },
  { id: 'letters', first: 45, last: 66 },
];

export const familyOf = (bookId: number): Family => FAMILIES.find((f) => bookId <= f.last)?.id ?? 'letters';
