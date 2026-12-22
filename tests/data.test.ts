/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { cardText } from '@/domain/verseCard';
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
  test('Néo-Crampon : chapitres coupés autrement, versets regroupés et notes écartées', () => {
    expect(text('ncl', 39004001)[0]).toMatchObject({ chapter: 3, verse: 19 });
    expect(text('ncl', 29002028)[0]).toMatchObject({ chapter: 3, verse: 1 });
    expect(text('ncl', 32001017)[0]).toMatchObject({ chapter: 2, verse: 1 });
    expect(text('ncl', 19051001)[0]).toMatchObject({ chapter: 51, verse: 3 });
    expect(text('ncl', 5005019)[0].text).toMatch(/Tu ne déroberas pas/);
    expect(text('ncl', 27003024)[0].text).toMatch(/^Alors le roi Nabuchodonosor/);
    expect(text('ncl', 27003023).map((v) => v.verse)).toEqual([23]);
    expect(text('ncl', 17010003)[0].text).toMatch(/toute sa race\.$/);
    expect(text('ncl', 40005005)[0].text).toMatch(/ceux qui sont doux/);
    expect(text('ncl', 41009001)).toHaveLength(1);
    expect(text('ncl', 13011047)[0].text).toMatch(/^Eliel, Obed et Jasiel/);
    expect(db.prepare("SELECT COUNT(*) AS n FROM bible_verse_texts WHERE translation_id = 'ncl' AND (text LIKE '%*%' OR text LIKE '%Vulgate%' OR text GLOB '*ÉPOU[XS]*' OR text GLOB '*Chap[.,]*')").get()).toEqual({ n: 0 });
  });
  test('chaque traduction porte sa licence', () => {
    expect(db.prepare('SELECT id, license FROM bible_translations ORDER BY id').all()).toEqual([
      { id: 'lsg1910', license: 'Public domain' }, { id: 'ncl', license: 'CC BY-SA 4.0' }, { id: 'web', license: 'Public domain' },
    ]);
  });
  test('versets proposés : un seul verset imprimé par traduction, avec de quoi lire autour', () => {
    const picks = db.prepare('SELECT position, verse_id AS id FROM daily_verses ORDER BY position').all() as { position: number; id: number }[];
    expect(picks.length).toBeGreaterThan(365);
    expect(picks.map((x) => x.position)).toEqual(picks.map((_, i) => i));
    const around = db.prepare("SELECT 1 FROM passages WHERE origin = 'generated' AND verse_start_id <= ? AND verse_end_id >= ? AND verse_end_id > verse_start_id");
    for (const { id } of picks) {
      for (const t of ['lsg1910', 'ncl', 'web']) if (text(t, id).length !== 1) throw new Error(`${t} ${id}`);
      if (!around.get(id, id)) throw new Error(`rien autour de ${id}`);
    }
  });
  test("un verset proposé ne commence jamais par le titre du psaume", () => {
    const rows = db.prepare("SELECT t.translation_id AS t, t.text, t.layout FROM daily_verses d JOIN bible_verse_texts t ON t.verse_start_id <= d.verse_id AND t.verse_end_id >= d.verse_id").all() as { t: string; text: string; layout: string | null }[];
    const shown = rows.map((r) => cardText(r.text, r.layout ? JSON.parse(r.layout) : null));
    expect(shown.filter((x) => /^(Cantique|Psaume|Au (chef|maître)|Du maître|Prière|Hymne|De (David|Salomon)|Chant des|A Psalm|A Song|By David|For the Chief)/.test(x))).toEqual([]);
    expect(shown).toContain('L’Éternel est mon berger: je ne manquerai de rien.');
  });
  test('Découvrir : chaque numéro imprimé ouvre un texte et ce qui l’entoure', () => {
    const passages = db.prepare("SELECT verse_start_id AS start, verse_end_id AS end FROM passages WHERE origin = 'generated'").all() as { start: number; end: number }[];
    passages.sort((a, b) => a.start - b.start);
    for (const t of ['lsg1910', 'ncl', 'web']) {
      const rows = db.prepare('SELECT book_id AS book, chapter, verse, verse_end_id AS id, text FROM bible_verse_texts WHERE translation_id = ? AND verse > 0 ORDER BY verse_end_id').all(t) as { book: number; chapter: number; verse: number; id: number; text: string }[];
      expect(new Set(rows.map((r) => r.book)).size).toBe(66);
      expect(new Set(rows.map((r) => `${r.book} ${r.chapter} ${r.verse}`)).size).toBe(rows.length);
      let i = 0;
      const lost = rows.filter((r) => {
        while (i < passages.length && passages[i].end < r.id) i += 1;
        return !r.text.trim() || !passages[i] || passages[i].start > r.id;
      });
      expect(lost).toEqual([]);
    }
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
