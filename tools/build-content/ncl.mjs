// Néo-Crampon Libre : sépare le texte biblique des notes d'éditeur et relie sa numérotation
// à celle de la Segond, selon data/versification/ncl.json. Toute correction sans effet fait échouer le build.
const fail = (m) => { throw new Error(`Néo-Crampon : ${m}`); };
const ref = (v) => `${v.chapter}:${v.verse}`;
const rank = (r) => { const [c, v] = r.split(':').map(Number); return c * 1000 + v; };
const within = (v, from, to) => v.chapter * 1000 + v.verse >= rank(from) && v.chapter * 1000 + v.verse <= rank(to);
/** Intertitre : au moins trois lettres, toutes en capitales. */
const isHeading = (text) => !/[a-zß-ÿœ]/.test(text) && text.replace(/[^A-ZÀ-ÝŒ]/g, '').length >= 3;

export function cleanNcl(books, rules) {
  for (const [code, from, to] of rules.skip) {
    const kept = books[code].filter((v) => !within(v, from, to));
    if (kept.length === books[code].length) fail(`rien à écarter en ${code} ${from}`);
    books[code] = kept;
  }
  for (const [where, text] of rules.remove) {
    const [code, r] = where.split(' ');
    const v = books[code].find((x) => ref(x) === r) ?? fail(`${where} introuvable`);
    const toEnd = text.endsWith('…');
    const wanted = toEnd ? text.slice(0, -1) : text;
    const i = v.segments.findLastIndex((s) => (s.text === wanted) || (toEnd && s.text.includes(wanted)));
    const at = i >= 0 ? i : v.segments.findIndex((s) => s.text.includes(wanted));
    if (at < 0) fail(`« ${wanted} » absent de ${where}`);
    const s = v.segments[at];
    if (toEnd) { s.text = s.text.slice(0, s.text.indexOf(wanted)); v.segments.length = at + 1; }
    else s.text = s.text.replace(wanted, '');
  }
  for (const [where, [mark, verse]] of Object.entries(rules.split)) {
    const [code, r] = where.split(' ');
    const at = books[code].findIndex((x) => ref(x) === r);
    const s = books[code][at]?.segments.at(-1);
    if (!s?.text.includes(mark)) fail(`« ${mark} » absent de ${where}`);
    const [before, after] = s.text.split(mark);
    s.text = before;
    books[code].splice(at + 1, 0, { chapter: books[code][at].chapter, verse, last: verse, segments: [{ style: '', text: after }] });
  }
  for (const code in books) {
    for (const v of books[code]) {
      v.segments = v.segments
        .map((s) => ({ ...s, text: s.text.replace(/(?<=[a-zà-ÿ])’ (?=[a-zà-ÿœA-ZÀ-Ý])/gi, '’').replace(/\s+/g, ' ').trim() }))
        .filter((s, i) => s.text && !(i > 0 && isHeading(s.text)));
    }
    books[code] = books[code].filter((v) => v.segments.length);
    // Les retraits de la source varient d'un verset à l'autre sans suivre le poème : chaque verset d'un psaume ouvre un vers.
    if (code === 'PSA') for (const v of books[code]) v.segments.forEach((s) => { s.style = 'q1'; });
  }
}

export function numberNcl(books, lsg, rules, vid) {
  const used = new Set();
  for (const code in books) {
    const printed = new Map(lsg[code].map((v, i) => [ref(v), i]));
    const runs = rules.runs.filter(([c]) => c === code).map(([, from, to, target]) => ({ from, to, at: printed.get(target) ?? fail(`cible ${code} ${target}`), last: null }));
    for (const v of books[code]) {
      const key = `${code} ${ref(v)}`;
      const ex = rules.explicit[key];
      if (ex) {
        const [, c, a, b] = /^(\d+):(\d+)-(\d+)$/.exec(ex);
        v.start = vid(code, +c, +a); v.end = vid(code, +c, +b);
        used.add(key);
        continue;
      }
      const run = runs.find((r) => within(v, r.from, r.to));
      const twin = lsg[code][run ? run.at++ : printed.get(ref(v))] ?? fail(`${key} sans équivalent`);
      if (run) run.last = ref(v);
      v.start = twin.start; v.end = twin.end;
      // Un psaume dont le titre est imprimé à part, dans le verset 1 ou à sa place.
      if (code === 'PSA' && v.start % 1000 === 0 && (v.segments.length > 1 || v.end % 1000 === 0)) v.segments[0].style = 'd';
    }
    for (const r of runs) if (r.last !== r.to) fail(`${code} ${r.from}-${r.to} s'arrête en ${r.last}`);
  }
  for (const key in rules.explicit) if (!used.has(key)) fail(`${key} introuvable`);
  books.PSA.find((v) => ref(v) === '101:1').segments[0].style = 'd';
}
