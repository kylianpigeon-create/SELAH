import { formatReference } from '@/domain/reference';
import { bookOf, chapterIdOf, type Chapter, type Lang, type PassageRef, type Range } from '@/domain/types';
import { contentDb } from './connection';

export type Translation = { id: string; lang: Lang; name: string; license: string };
export type Book = { id: number; code: string; testament: 'old' | 'new'; section: string; chapters: number; name: string; summary: string };
export type VerseRow = { chapter: number; verse: number; start: number; end: number; text: string; layout: [string, number][] | null };
export type Commentary = { context: string; explanation: string; key: string; history: string | null; theology: string | null; status: 'draft' | 'reviewed'; reviewer: string | null };
export type PathKind = 'story' | 'theme';
export type Path = { id: string; kind: PathKind; source: string | null; title: string; description: string; count: number };

const cache = new Map<string, unknown>();
/** content.db ne change jamais pendant l'exécution : ce qui est lu une fois reste valable. */
function once<T>(key: string, read: () => T): T {
  if (!cache.has(key)) cache.set(key, read());
  return cache.get(key) as T;
}

const REF = 'id, verse_start_id AS start, verse_end_id AS end';

export const translations = () => once('translations', () => contentDb().getAllSync<Translation>('SELECT id, lang, name, license FROM bible_translations ORDER BY id'));

export const chapters = () => once('chapters', () => contentDb().getAllSync<Chapter>('SELECT id, verse_count AS verses FROM bible_chapters ORDER BY id'));

export const books = (lang: Lang) =>
  once(`books:${lang}`, () =>
    contentDb().getAllSync<Book>(
      `SELECT b.id, b.usfm_code AS code, b.testament, b.section, b.chapter_count AS chapters, n.name, n.summary
       FROM bible_books b JOIN bible_book_names n ON n.book_id = b.id AND n.lang = ? ORDER BY b.id`,
      lang,
    ),
  );

export const book = (id: number, lang: Lang) => books(lang).find((b) => b.id === id) ?? null;

export function verses(range: Range, translationId: string): VerseRow[] {
  return contentDb()
    .getAllSync<Omit<VerseRow, 'layout'> & { layout: string | null }>(
      `SELECT chapter, verse, verse_start_id AS start, verse_end_id AS end, text, layout FROM bible_verse_texts
       WHERE translation_id = ? AND verse_start_id <= ? AND verse_end_id >= ? AND book_id = ? ORDER BY position`,
      translationId, range.end, range.start, bookOf(range.start),
    )
    .map((v) => ({ ...v, layout: v.layout ? JSON.parse(v.layout) : null }));
}


/** Référence écrite avec la numérotation de la traduction choisie. */
export function reference(range: Range, translationId: string, lang: Lang): string {
  return once(`ref:${range.start}-${range.end}:${translationId}:${lang}`, () => {
    const rows = verses(range, translationId);
    const b = book(bookOf(range.start), lang);
    if (!rows.length || !b) return '';
    const ends = chapters().find((c) => c.id === chapterIdOf(range.end));
    const whole = range.start % 1000 <= 1 && !!ends && range.end === ends.id * 1000 + ends.verses;
    const first = rows[0];
    const last = rows[rows.length - 1];
    return formatReference({ lang, bookCode: b.code, bookName: b.name, first, last, whole });
  });
}

export function nextGenerated(from: number): PassageRef | null {
  return contentDb().getFirstSync<PassageRef>(`SELECT ${REF} FROM passages WHERE origin = 'generated' AND verse_end_id >= ? ORDER BY verse_start_id LIMIT 1`, from);
}

export const nextChapter = (from: number): Chapter | null => chapters().find((c) => c.id * 1000 + c.verses >= from) ?? null;

export const curated = () => once('curated', () => contentDb().getAllSync<PassageRef>(`SELECT ${REF} FROM passages WHERE origin = 'curated' ORDER BY id`));

export const passageAt = (range: Range, preferredId?: string | null): PassageRef => {
  const all = contentDb().getAllSync<PassageRef>(`SELECT ${REF} FROM passages WHERE verse_start_id = ? AND verse_end_id = ? ORDER BY origin`, range.start, range.end);
  return all.find((p) => p.id === preferredId) ?? all[0] ?? { id: null, ...range };
};

export function passageTitle(id: string | null, lang: Lang): string | null {
  if (!id) return null;
  return once(`title:${id}:${lang}`, () => contentDb().getFirstSync<{ title: string }>('SELECT title FROM passage_titles WHERE passage_id = ? AND lang = ?', id, lang)?.title ?? null);
}

export function commentary(id: string | null, lang: Lang): Commentary | null {
  if (!id) return null;
  return contentDb().getFirstSync<Commentary>(
    'SELECT context, explanation, key_idea AS key, history, theology, status, reviewer FROM passage_commentaries WHERE passage_id = ? AND lang = ?', id, lang,
  );
}

export const paths = (lang: Lang) =>
  once(`paths:${lang}`, () =>
    contentDb()
      .getAllSync<Path>(
        `SELECT p.id, p.kind, p.source, t.title, t.description, (SELECT COUNT(*) FROM discovery_path_items i WHERE i.path_id = p.id) AS count
         FROM discovery_paths p JOIN discovery_path_texts t ON t.path_id = p.id AND t.lang = ? ORDER BY p.position`,
        lang,
      )
      .map((p) => ({ ...p, source: p.source ? (JSON.parse(p.source)[lang] ?? null) : null })),
  );

export const path = (id: string | null | undefined, lang: Lang) => paths(lang).find((p) => p.id === id) ?? null;

export const pathItems = (pathId: string) =>
  once(`items:${pathId}`, () =>
    contentDb().getAllSync<PassageRef>(
      `SELECT p.id, p.verse_start_id AS start, p.verse_end_id AS end FROM discovery_path_items i JOIN passages p ON p.id = i.passage_id WHERE i.path_id = ? ORDER BY i.position`,
      pathId,
    ),
  );

/** Histoire ou thème auquel appartient un passage, avec sa place. */
export function pathOfPassage(id: string | null, lang: Lang): { path: Path; position: number } | null {
  if (!id) return null;
  const row = contentDb().getFirstSync<{ path_id: string; position: number }>('SELECT path_id, position FROM discovery_path_items WHERE passage_id = ? LIMIT 1', id);
  const found = row && path(row.path_id, lang);
  return found ? { path: found, position: row.position } : null;
}
