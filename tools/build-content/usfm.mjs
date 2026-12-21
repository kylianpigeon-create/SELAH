// Lit un fichier USFM et rend ses versets avec leur mise en page.
// Notes, renvois, introductions et titres éditoriaux sont écartés :
// l'app n'affiche que le texte biblique.

const SKIP_LINE = /^\\(id|ide|h|toc\d|toca\d|mt\d?|mte\d?|imt\d?|imte\d?|ip|ipi|im|imi|is\d?|io\d?|iot|ili\d?|ib|ie|ior|iex|s\d?|sr|r|mr|ms\d?|rem|sts|usfm|cl|cp|sp|sd\d?|cd|qa|restore|periph|pb)\b/;
const NOTES = /\\(f|fe|x|ef|ex)\s[\s\S]*?\\\1\*/g;

export function cleanInline(text) {
  return text
    .replace(/\\fig[\s\S]*?\\fig\*/g, '')
    .replace(/\\(\+?)(ior|rq|va|vp|ca)\s[\s\S]*?\\\1\2\*/g, '')
    .replace(/\|[^\\]*(?=\\\+?\w+\*)/g, '')
    .replace(/\\\+?[a-z]+\d*\*/g, '')
    .replace(/\\\+?[a-z]+\d*\s?/g, '')
    .replace(/[ \t\r\n]+/g, ' ')
    .replace(/ ([,.;:!?])(?=[^\s]|$|\s)/g, (m, p) => (/[.,]/.test(p) ? p : m));
}

/** @returns {{code:string, verses:{chapter:number, verse:number, last:number, segments:{style:string,text:string}[]}[]}} */
export function parseUsfm(source) {
  const code = /\\id\s+(\w{3})/.exec(source)?.[1];
  const body = source.replace(/^\uFEFF/, '').replace(NOTES, '');
  const tokens = body.split(/(?=\\(?:c|v|p|m|mi|nb|b|d|q\d?|qr|qc|qm\d?|pi\d?|pc|pm|pmo|li\d?|tr|s\d?|r|ms\d?|mr|sp|cl|ip|ipi|is\d?|io\d?|imt\d?|ili\d?|ib|ie|mt\d?|h|id|ide|toc\d|qa|sr|sd\d?)(?:\s|$))/);
  const verses = [];
  let chapter = 0;
  let current = null;
  let style = 'p';
  let fresh = true;
  let heading = null;
  const open = (v) => { if (heading) { v.heading = heading; heading = null; } verses.push(v); return v; };
  const push = (text) => {
    const clean = cleanInline(text);
    if (!clean.trim()) return;
    if (!current) return;
    if (fresh || !current.segments.length) current.segments.push({ style: fresh ? style : '', text: clean });
    else current.segments[current.segments.length - 1].text += clean;
    fresh = false;
  };
  for (const token of tokens) {
    if (/^\\s1?\s/.test(token) && chapter) { heading = cleanInline(token.replace(/^\\s1?\s/, '')).trim(); continue; }
    if (SKIP_LINE.test(token)) continue;
    const m = /^\\([a-z]+\d?)\s?([\s\S]*)$/.exec(token);
    if (!m) continue;
    const [, tag, rest] = m;
    if (tag === 'c') {
      chapter = Number(/^\s*(\d+)/.exec(rest)[1]);
      current = null; style = 'p'; fresh = true;
      continue;
    }
    if (!chapter) continue;
    if (tag === 'v') {
      const v = /^\s*(\d+)(?:[-,](\d+))?[a-z]?\s*([\s\S]*)$/.exec(rest);
      current = open({ chapter, verse: Number(v[1]), last: Number(v[2] ?? v[1]), segments: [] });
      push(v[3]);
      continue;
    }
    if (tag === 'd') {
      // Titre d'un psaume. Avant le verset 1, il devient le verset 0.
      if (!current) current = open({ chapter, verse: 0, last: 0, segments: [] });
      style = 'd'; fresh = true; push(rest);
      if (current.verse === 0) current = null;
      style = 'p'; fresh = true;
      continue;
    }
    style = tag === 'tr' ? 'p' : tag; fresh = true;
    push(rest);
  }
  for (const v of verses) v.segments = v.segments.map((s) => ({ ...s, text: s.text.replace(/\s+/g, ' ').trim() })).filter((s) => s.text);
  return { code, verses };
}
