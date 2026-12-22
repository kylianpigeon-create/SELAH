import { formatReference } from '@/domain/reference';
import { bookOf, chapterIdOf, type Chapter, type Lang, type Range } from '@/domain/types';
import { cardText } from '@/domain/verseCard';
import { contentDb } from './connection';

export type Translation = { id: string; lang: Lang; name: string; license: string };
export type Book = { id: number; code: string; testament: 'old' | 'new'; section: string; chapters: number; name: string; abbr: string; summary: string };
export type VerseRow = { chapter: number; verse: number; start: number; end: number; text: string; layout: [string, number][] | null };

const cache = new Map<string, unknown>();
/** content.db ne change jamais pendant l'exécution : ce qui est lu une fois reste valable. */
function once<T>(key: string, read: () => T): T {
  if (!cache.has(key)) cache.set(key, read());
  return cache.get(key) as T;
}

export const translations = () => once('translations', () => contentDb().getAllSync<Translation>('SELECT id, lang, name, license FROM bible_translations ORDER BY id'));

/** Titulaire des droits, pour les traductions qui ne sont pas du domaine public. */
const HOLDERS: Record<string, { short: string; full: string }> = { ncl: { short: 'Tibériade', full: 'Fraternité de Tibériade' } };

/** Mention de la traduction hors de l'app : sa licence peut imposer de citer l'auteur. Sur la carte, elle tient sur deux lignes courtes. */
export function credit(translationId: string, place: 'card' | 'text'): string {
  const found = translations().find((x) => x.id === translationId);
  if (!found) return '';
  const holder = HOLDERS[found.id];
  if (!holder) return found.name;
  return place === 'card' ? `${found.name}\n© ${holder.short}, ${found.license}` : `${found.name} © ${holder.full}, ${found.license}`;
}

export const chapters = () => once('chapters', () => contentDb().getAllSync<Chapter>('SELECT id, verse_count AS verses FROM bible_chapters ORDER BY id'));

export const books = (lang: Lang) =>
  once(`books:${lang}`, () =>
    contentDb().getAllSync<Book>(
      `SELECT b.id, b.usfm_code AS code, b.testament, b.section, b.chapter_count AS chapters, n.name, n.abbr, n.summary
       FROM bible_books b JOIN bible_book_names n ON n.book_id = b.id AND n.lang = ? ORDER BY b.id`,
      lang,
    ),
  );

export const book = (id: number, lang: Lang) => books(lang).find((b) => b.id === id) ?? null;

type StoredRow = Omit<VerseRow, 'layout'> & { layout: string | null };
const COLUMNS = 'chapter, verse, verse_start_id AS start, verse_end_id AS end, text, layout';
const withLayout = (v: StoredRow): VerseRow => ({ ...v, layout: v.layout ? JSON.parse(v.layout) : null });

export const verses = (range: Range, translationId: string): VerseRow[] =>
  contentDb()
    .getAllSync<StoredRow>(
      `SELECT ${COLUMNS} FROM bible_verse_texts
       WHERE translation_id = ? AND verse_start_id <= ? AND verse_end_id >= ? AND book_id = ? ORDER BY position`,
      translationId, range.end, range.start, bookOf(range.start),
    )
    .map(withLayout);

/** Texte d'un verset seul, sans le titre du psaume, avec les retours à la ligne des vers. */
export function verseText(verse: number, translationId: string): string {
  // Une traduction imprime parfois un verset canonique sur deux numéros (1 Samuel 20.42-43) : on garde les deux.
  return verses({ start: verse, end: verse }, translationId).map((row) => cardText(row.text, row.layout)).join(' ');
}

/** Référence écrite avec la numérotation de la traduction choisie. */
export function reference(range: Range, translationId: string, lang: Lang): string {
  return once(`ref:${range.start}-${range.end}:${translationId}:${lang}`, () => {
    const rows = verses(range, translationId);
    const b = book(bookOf(range.start), lang);
    if (!rows.length || !b) return '';
    const ends = chapters().find((c) => c.id === chapterIdOf(range.end));
    const first = rows[0];
    const last = rows[rows.length - 1];
    // « Malachie 3 » ne se dit que si tout le chapitre imprimé est là : les traductions ne coupent pas toutes au même endroit.
    const printed = contentDb().getFirstSync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM bible_verse_texts WHERE translation_id = ? AND book_id = ? AND chapter BETWEEN ? AND ? AND verse_end_id % 1000 > 0`,
      translationId, bookOf(range.start), first.chapter, last.chapter,
    )?.n;
    const whole = range.start % 1000 <= 1 && !!ends && range.end === ends.id * 1000 + ends.verses && printed === rows.filter((r) => r.end % 1000 > 0).length;
    return formatReference({ lang, bookCode: b.code, bookName: b.name, first, last, whole });
  });
}

/** Chapitres d'un livre, tels que la traduction les imprime : Malachie en a 3 ou 4. */
export const printedChapters = (bookId: number, translationId: string) =>
  once(`chapters:${bookId}:${translationId}`, () =>
    contentDb().getAllSync<{ n: number }>('SELECT DISTINCT chapter AS n FROM bible_verse_texts WHERE translation_id = ? AND book_id = ? ORDER BY chapter', translationId, bookId).map((r) => r.n),
  );

/** Un chapitre entier, tel que la traduction l'imprime. */
export const chapterVerses = (bookId: number, chapter: number, translationId: string): VerseRow[] =>
  contentDb()
    .getAllSync<StoredRow>(`SELECT ${COLUMNS} FROM bible_verse_texts WHERE translation_id = ? AND book_id = ? AND chapter = ? ORDER BY position`, translationId, bookId, chapter)
    .map(withLayout);

/** Versets proposés un par un, dans leur ordre mélangé. */
export const picks = () => once('picks', () => contentDb().getAllSync<{ id: number }>('SELECT verse_id AS id FROM daily_verses ORDER BY position').map((r) => r.id));

/** Ce qui entoure un verset : quelques phrases, jamais un livre entier. */
export const around = (verse: number): Range | null =>
  contentDb().getFirstSync<Range>("SELECT verse_start_id AS start, verse_end_id AS end FROM passages WHERE origin = 'generated' AND verse_start_id <= ? AND verse_end_id >= ? LIMIT 1", verse, verse);
