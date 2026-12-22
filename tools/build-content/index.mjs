// Génère assets/db/content.db à partir de data/.
// `--release` refuse tout commentaire non relu.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { cleanNcl, numberNcl } from './ncl.mjs';
import { parseUsfm } from './usfm.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const at = (...p) => path.join(ROOT, ...p);
const RELEASE = process.argv.includes('--release');
const fail = (m) => { throw new Error(m); };

const PUBLIC_DOMAIN = { license: 'Public domain' };
const TRANSLATIONS = [
  { id: 'lsg1910', lang: 'fr', name: 'Louis Segond 1910', dir: 'fraLSG', date: '2026-12-08', sha: '8099c448e9595dca7271ac6ec808bd19156b5a31e252bf753293a0e5d4ac1f3e', ...PUBLIC_DOMAIN },
  { id: 'ncl', lang: 'fr', name: 'Néo-Crampon Libre', dir: 'francl', date: '2026-12-08', sha: '8236830580a29bfb40a4e554786fda497a59afcd8cff9aa26b35ab16da82acb3', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { id: 'web', lang: 'en', name: 'World English Bible', dir: 'engwebp', date: '2026-12-21', sha: 'f82ddd3c69b25c72da7c9a43648901852a9c9967d682c90ec6ba36366c241e7e', ...PUBLIC_DOMAIN },
];

const books = fs.readFileSync(at('data/books.psv'), 'utf8').trim().split('\n').map((l, i) => {
  const [code, section, abbr, fr, en] = l.split('|');
  return { id: i + 1, code, section, abbr, fr, en, testament: i < 39 ? 'old' : 'new' };
});
if (books.length !== 66) fail(`66 livres attendus, ${books.length} lus`);
const bookId = Object.fromEntries(books.map((b) => [b.code, b.id]));
const vid = (code, chapter, verse) => bookId[code] * 1e6 + chapter * 1e3 + verse;

function load(t) {
  const zip = at('data/bible', `${t.dir}_usfm.zip`);
  if (fs.existsSync(zip) && createHash('sha256').update(fs.readFileSync(zip)).digest('hex') !== t.sha) fail(`Somme de contrôle différente pour ${t.dir}`);
  const out = {};
  const names = {};
  for (const f of fs.readdirSync(at('data/bible', t.dir)).filter((f) => f.endsWith('.usfm'))) {
    const source = fs.readFileSync(at('data/bible', t.dir, f), 'utf8');
    const { code, verses } = parseUsfm(source);
    if (!bookId[code]) continue;
    out[code] = verses;
    names[code] = { name: /\\toc2 (.+)/.exec(source)[1].trim(), abbr: /\\toc3 (.+)/.exec(source)?.[1].trim() };
  }
  if (Object.keys(out).length !== 66) fail(`${t.dir} : ${Object.keys(out).length} livres`);
  return { verses: out, names };
}

const data = Object.fromEntries(TRANSLATIONS.map((t) => [t.id, load(t)]));

// ---- Numérotation : chaque verset imprimé reçoit une plage canonique ----
const web = data.web.verses;
for (const code in web) for (const v of web[code]) {
  // Doxologie de Romains : 14.24-26 dans la WEB, 16.25-27 dans la numérotation courante.
  const dox = code === 'ROM' && v.chapter === 14 && v.verse > 23;
  v.start = dox ? vid('ROM', 16, v.verse + 1) : vid(code, v.chapter, v.verse);
  v.end = dox ? v.start : vid(code, v.chapter, v.last);
}
web.ROM = web.ROM.filter((v) => v.segments.length).sort((a, b) => a.start - b.start);

const map = JSON.parse(fs.readFileSync(at('data/versification/lsg1910.json'), 'utf8'));
const lsg = data.lsg1910.verses;
const count = (list, ch) => list.filter((v) => v.chapter === ch && v.verse > 0).length;
for (const [code, a, b] of map.linear) {
  const L = lsg[code].filter((v) => v.chapter >= a && v.chapter <= b);
  const W = web[code].filter((v) => v.chapter >= a && v.chapter <= b);
  if (L.length !== W.length) fail(`${code} ${a}-${b} : ${L.length} versets contre ${W.length}`);
  L.forEach((v, i) => { v.start = W[i].start; v.end = W[i].end; });
}
for (const code in lsg) for (const v of lsg[code]) {
  if (v.start) continue;
  const ex = map.explicit[`${code} ${v.chapter}:${v.verse}`];
  if (ex) { v.start = vid(ex[0], ex[1], ex[2]); v.end = vid(ex[0], ex[3], ex[4]); continue; }
  const sh = map.shift.find(([c, ch, a, b]) => c === code && ch === v.chapter && v.verse >= a && v.verse <= b);
  let n = v.verse + (sh ? sh[4] : 0);
  let from = n;
  if (code === 'PSA') {
    const W = web.PSA.filter((w) => w.chapter === v.chapter);
    const titled = W.some((w) => w.verse === 0);
    const extra = v.chapter === 13 ? 1 : count(lsg.PSA, v.chapter) - count(W, v.chapter);
    if (extra && !titled) fail(`Psaume ${v.chapter} : décalage sans titre`);
    if (extra === 2 && !map.psalmsWithTwoTitleVerses.includes(v.chapter)) fail(`Psaume ${v.chapter} : deux versets de titre non déclarés`);
    n = Math.max(0, v.verse - extra);
    from = n === 1 && !extra && titled ? 0 : n; // le titre est imprimé dans le verset 1
  }
  v.start = vid(code, v.chapter, from);
  v.end = vid(code, v.chapter, n + (v.last - v.verse));
}

// Titre de psaume imprimé au début du verset 1 : marqué « d » pour ne pas passer pour le verset. Le psaume 119 n'a pas de titre en français.
for (const v of lsg.PSA) if (v.start % 1000 === 0 && v.end % 1000 > 0 && v.chapter !== 119 && v.segments.length > 1) v.segments[0].style = 'd';

const nclRules = JSON.parse(fs.readFileSync(at('data/versification/ncl.json'), 'utf8'));
cleanNcl(data.ncl.verses, nclRules);
numberNcl(data.ncl.verses, lsg, nclRules, vid);

// ---- Structure canonique et contrôles ----
const canonical = new Set();
for (const id of ['web', 'lsg1910']) for (const code in data[id].verses) for (const v of data[id].verses[code]) {
  if (Math.floor(v.start / 1000) === Math.floor(v.end / 1000)) for (let i = v.start; i <= v.end; i++) canonical.add(i);
  else { canonical.add(v.start); canonical.add(v.end); }
}
const all = [...canonical].sort((a, b) => a - b);
const chapters = new Map();
for (const id of all) {
  const ch = Math.floor(id / 1000);
  if (id % 1000) chapters.set(ch, Math.max(chapters.get(ch) ?? 0, id % 1000));
}
for (const [ch, max] of chapters) for (let v = 1; v <= max; v++) if (!canonical.has(ch * 1000 + v)) fail(`Verset absent des deux traductions : ${ch * 1000 + v}`);
for (const t of TRANSLATIONS) {
  const covered = new Set();
  for (const list of Object.values(data[t.id].verses)) for (const v of list) for (let i = v.start; i <= v.end; i++) covered.add(i);
  const missing = all.filter((i) => i % 1000 && !covered.has(i));
  // Versets que la WEB laisse vides, car absents des plus anciens manuscrits.
  const allowed = { web: [42017036, 44008037, 44015034, 44024007], ncl: nclRules.absent }[t.id] ?? [];
  const bad = missing.filter((i) => !allowed.includes(i));
  if (bad.length) fail(`${t.id} : ${bad.length} versets sans texte (${bad.slice(0, 5)})`);
}

// ---- Découpage en passages ----
const MAX = 28, MIN = 5, TARGET = 16;
const generated = [];
for (const b of books) {
  const list = lsg[b.code];
  let sections = [];
  for (const v of list) {
    const prev = sections.at(-1);
    if (!prev || prev.chapter !== v.chapter || v.heading) sections.push({ chapter: v.chapter, title: v.heading ?? null, verses: [v] });
    else prev.verses.push(v);
  }
  // Une section sans intertitre continue la précédente, sauf dans les recueils.
  let carried = null;
  for (const s of sections) {
    if (s.title) carried = s.title;
    else if (carried && !['PSA', 'PRO'].includes(b.code)) s.title = `${carried} (suite)`;
  }
  const merged = [];
  for (const s of sections) {
    const prev = merged.at(-1);
    if (prev && prev.chapter === s.chapter && (s.verses.length < MIN || prev.verses.length < MIN) && prev.verses.length + s.verses.length <= MAX) { prev.verses.push(...s.verses); prev.title ??= s.title; }
    else merged.push(s);
  }
  for (const s of merged) {
    let rest = s.verses;
    let part = 0;
    while (rest.length) {
      let cut = rest.length;
      if (rest.length > MAX) {
        const parts = Math.ceil(rest.length / TARGET);
        const ideal = Math.round(rest.length / parts);
        let best = Infinity;
        for (let i = MIN; i <= Math.min(MAX, rest.length - MIN); i++) {
          const para = ['p', 'm', 'pi1'].includes(rest[i].segments[0]?.style);
          const score = Math.abs(i - ideal) + (para ? 0 : 6);
          if (score < best) { best = score; cut = i; }
        }
      }
      const chunk = rest.slice(0, cut);
      rest = rest.slice(cut);
      const start = Math.min(...chunk.map((v) => v.start)), end = Math.max(...chunk.map((v) => v.end));
      generated.push({ id: `g-${start}-${end}`, start, end, title: !s.title || part === 0 ? s.title : s.title.replace(/( \(suite\))?$/, ' (suite)') });
      part++;
    }
  }
}
generated.sort((a, b) => a.start - b.start);

// ---- Versets proposés un par un ----
const picks = [];
for (const line of fs.readFileSync(at('data/verses.txt'), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const [code, ...refs] = line.split(' ');
  if (!bookId[code]) fail(`Livre inconnu : ${code}`);
  for (const ref of refs) {
    const [chapter, verse] = ref.split(':').map(Number);
    const id = vid(code, chapter, verse);
    if (picks.includes(id)) fail(`Verset proposé deux fois : ${code} ${ref}`);
    for (const t of TRANSLATIONS) {
      // Imprimé seul dans chaque traduction ; le titre d'un psaume (verset 0) peut être collé au verset 1.
      const found = data[t.id].verses[code].filter((v) => v.start <= id && v.end >= id);
      if (found.length !== 1 || found[0].end !== id || (found[0].start !== id && found[0].start % 1000)) fail(`${t.id} : ${code} ${ref} n'est pas un verset seul`);
    }
    picks.push(id);
  }
}
// Ordre mélangé une fois pour toutes : le verset du jour est le même dans l'app, le widget et le fond d'écran.
const shuffleKey = (id) => createHash('sha256').update(`selah-${id}`).digest('hex');
picks.sort((a, b) => (shuffleKey(a) < shuffleKey(b) ? -1 : 1));
generated.forEach((p, i) => { if (i && generated[i - 1].end > p.start) fail(`Passages qui se chevauchent : ${generated[i - 1].id} ${p.id}`); });

// ---- Écriture ----
fs.mkdirSync(at('assets/db'), { recursive: true });
const file = at('assets/db/content.db');
fs.rmSync(file, { force: true });
const db = new DatabaseSync(file);
db.exec('PRAGMA page_size = 4096; PRAGMA journal_mode = DELETE; PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(at('docs/schema/content.sql'), 'utf8'));
db.exec('BEGIN');
const ins = (table, n) => { const s = db.prepare(`INSERT INTO ${table} VALUES (${Array(n).fill('?').join(',')})`); return (...a) => s.run(...a); };
const I = { t: ins('bible_translations', 8), b: ins('bible_books', 5), n: ins('bible_book_names', 5), c: ins('bible_chapters', 4), v: ins('bible_verses', 3), x: ins('bible_verse_texts', 9), p: ins('passages', 4), pt: ins('passage_titles', 3), k: ins('passage_commentaries', 11), d: ins('discovery_paths', 4), dt: ins('discovery_path_texts', 4), di: ins('discovery_path_items', 3), dv: ins('daily_verses', 2) };
for (const t of TRANSLATIONS) I.t(t.id, t.lang, t.name, t.license, t.licenseUrl ?? `https://ebible.org/find/details.php?id=${t.dir}`, `https://ebible.org/Scriptures/${t.dir}_usfm.zip`, t.date, t.sha);
for (const b of books) {
  I.b(b.id, b.code, b.testament, b.section, [...chapters.keys()].filter((c) => Math.floor(c / 1000) === b.id).length);
  I.n(b.id, 'fr', data.lsg1910.names[b.code].name, b.abbr, b.fr);
  I.n(b.id, 'en', data.web.names[b.code].name, data.web.names[b.code].abbr ?? b.code, b.en);
}
for (const [c, n] of chapters) I.c(c, Math.floor(c / 1000), c % 1000, n);
for (const id of all) I.v(id, Math.floor(id / 1000), id % 1000);
for (const t of TRANSLATIONS) {
  let pos = 0;
  for (const b of books) for (const v of data[t.id].verses[b.code]) {
    if (!v.segments.length) continue;
    const text = v.segments.map((s) => s.text).join(' ');
    const layout = v.segments.length === 1 && v.segments[0].style === '' ? null : JSON.stringify(v.segments.map((s) => [s.style, s.text.length]));
    I.x(t.id, ++pos, b.id, v.chapter, v.verse, v.start, v.end, text, layout);
  }
}
for (const p of generated) { I.p(p.id, p.start, p.end, 'generated'); if (p.title) I.pt(p.id, 'fr', p.title); }

picks.forEach((id, i) => I.dv(i, id));

let drafts = 0;
const seen = new Set();
const dir = at('data/discovery-paths');
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const path_ = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
  I.d(path_.id, path_.kind, path_.source ? JSON.stringify(path_.source) : null, path_.position);
  for (const lang of ['fr', 'en']) I.dt(path_.id, lang, path_.title[lang], path_.description[lang]);
  path_.passages.forEach((p, i) => {
    const m = /^(\w{3}) (\d+):(\d+)-(\d+)$/.exec(p.ref) ?? fail(`Référence illisible : ${p.ref}`);
    const [start, end] = [vid(m[1], +m[2], +m[3]), vid(m[1], +m[2], +m[4])];
    if (!canonical.has(start) || !canonical.has(end)) fail(`Verset inconnu : ${p.ref}`);
    if (seen.has(p.id)) fail(`Identifiant en double : ${p.id}`);
    seen.add(p.id);
    I.p(p.id, start, end, 'curated');
    for (const lang of ['fr', 'en']) I.pt(p.id, lang, p.title[lang]);
    const reviewer = p.reviewer ?? null;
    if (!reviewer) drafts++;
    I.k(p.id, 'fr', p.context, p.explanation, p.key, p.history ?? null, p.theology ?? null, 'SELAH', reviewer ? 'reviewed' : 'draft', reviewer, JSON.stringify(p.sources ?? []));
    I.di(path_.id, i + 1, p.id);
  });
}
if (drafts && RELEASE) fail(`${drafts} commentaires sans relecteur : publication refusée`);
const version = createHash('sha256').update(JSON.stringify([generated, all.length, fs.readdirSync(dir).map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8')), fs.readFileSync(at('data/books.psv'), 'utf8'), ['tools/build-content/index.mjs', 'tools/build-content/ncl.mjs', 'data/versification/ncl.json', 'data/verses.txt', 'docs/schema/content.sql'].map((f) => fs.readFileSync(at(f), 'utf8'))])).digest('hex').slice(0, 8);
db.exec('COMMIT; VACUUM; ANALYZE;');
const bad = db.prepare('PRAGMA foreign_key_check').all();
if (bad.length) fail('Clés étrangères incohérentes');
db.close();
fs.mkdirSync(at('src/database'), { recursive: true });
fs.writeFileSync(at('src/database/contentVersion.ts'), `// Généré par tools/build-content.\nexport const CONTENT_VERSION = '${version}';\n`);
const sizes = generated.map((p) => p.end - p.start + 1);
console.log(`content.db ${(fs.statSync(file).size / 1e6).toFixed(1)} Mo · ${all.length} versets · ${generated.length} passages générés (max ${Math.max(...sizes.filter((s) => s < 900))}) · ${seen.size} rédigés dont ${drafts} brouillons · ${picks.length} versets proposés · version ${version}`);
