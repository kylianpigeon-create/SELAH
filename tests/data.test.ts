/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { USER_MIGRATIONS } from '@/database/userMigrations';

const root = path.resolve(__dirname, '..');

describe('user.db', () => {
  test('la migration 1 correspond au schéma documenté', () => {
    const sql = fs.readFileSync(path.join(root, 'docs/schema/user.sql'), 'utf8').replace(/--.*/g, '');
    const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
    expect(squash(USER_MIGRATIONS[0])).toBe(squash(sql));
  });
  test('les migrations passent, et un seul favori actif par passage', () => {
    const db = new DatabaseSync(':memory:');
    USER_MIGRATIONS.forEach((m) => db.exec(m));
    const add = (id: string, deleted: string | null) => db.prepare("INSERT INTO favorites VALUES (?, NULL, 1, 2, 'x', 'x', ?)").run(id, deleted);
    add('1', 'supprimé');
    add('2', null);
    expect(() => add('3', null)).toThrow();
  });
});

describe('content.db', () => {
  const file = path.join(root, 'assets/db/content.db');
  const db = new DatabaseSync(file, { readOnly: true });
  const text = (t: string, id: number) => (db.prepare('SELECT chapter, verse, text FROM bible_verse_texts WHERE translation_id = ? AND verse_start_id <= ? AND verse_end_id >= ? ORDER BY position').all(t, id, id) as { chapter: number; verse: number; text: string }[]);

  test('passages témoins : le même verset dans les deux numérotations', () => {
    expect(text('lsg1910', 19051001)[0]).toMatchObject({ chapter: 51, verse: 3 });
    expect(text('web', 19051001)[0].text).toMatch(/^Have mercy on me/);
    expect(text('lsg1910', 39004001)[0].text).toMatch(/^Car voici, le jour vient/);
    expect(text('lsg1910', 32001017)[0]).toMatchObject({ chapter: 2, verse: 1 });
    expect(text('web', 32001017)[0].text).toMatch(/huge fish/);
    expect(text('lsg1910', 19023001)[0].text).toMatch(/L’Éternel est mon berger/);
  });
  test('aucun reste de balisage', () => {
    expect(db.prepare("SELECT COUNT(*) AS n FROM bible_verse_texts WHERE text LIKE '%\\%' OR text LIKE '%|%' OR text LIKE '%strong=%' OR TRIM(text) = ''").get()).toEqual({ n: 0 });
    expect(db.prepare("SELECT COUNT(*) AS n FROM passage_titles WHERE title LIKE '%\\%' OR title LIKE '%|%' OR TRIM(title) = ''").get()).toEqual({ n: 0 });
  });
  test('la mise en page redonne exactement le texte', () => {
    for (const r of db.prepare('SELECT text, layout FROM bible_verse_texts WHERE layout IS NOT NULL').all() as { text: string; layout: string }[]) {
      const lengths = (JSON.parse(r.layout) as [string, number][]).map(([, n]) => n);
      if (lengths.reduce((a, b) => a + b, 0) + lengths.length - 1 !== r.text.length) throw new Error(r.text);
    }
  });
  test('chaque passage rédigé a un commentaire et un titre dans les deux langues', () => {
    expect(db.prepare("SELECT p.id FROM passages p LEFT JOIN passage_commentaries c ON c.passage_id = p.id AND c.lang = 'fr' WHERE p.origin = 'curated' AND c.passage_id IS NULL").all()).toEqual([]);
    expect(db.prepare("SELECT p.id FROM passages p JOIN passage_titles t ON t.passage_id = p.id WHERE p.origin = 'curated' GROUP BY p.id HAVING COUNT(*) <> 2").all()).toEqual([]);
  });
});
