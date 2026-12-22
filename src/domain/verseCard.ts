/** Dimensions de la carte de verset, sur une base de 360 de large (composant Figma « Carte de verset »). */
export const CARD_WIDTH = 360;
export const CARD = {
  post: { height: 450, paddingY: 32 },
  story: { height: 640, paddingY: 84 },
} as const;
export type CardFormat = keyof typeof CARD;

export const CARD_PADDING_X = 32;
export const CARD_LINE_HEIGHT = 1.45;
/** Hauteur du pied (référence et traduction) et écart minimal avec le verset. */
const FOOTER = 38 + 24;
export const CREDIT_LINE = 16;
const MAX_SIZE = 30;
const MIN_SIZE = 14;
/** Largeur moyenne d'un caractère de Lora, en fraction de la taille. Un peu large : mieux vaut un texte plus petit que coupé. */
const CHARACTER = 0.52;

/** Nombre de lignes occupées par un texte, en coupant entre les mots. */
export function countLines(text: string, perLine: number): number {
  let lines = 0;
  for (const paragraph of text.split('\n')) {
    let used = 0;
    lines += 1;
    for (const word of paragraph.split(' ')) {
      if (used > 0 && used + 1 + word.length > perLine) {
        lines += 1;
        used = word.length;
      } else used += (used > 0 ? 1 : 0) + word.length;
    }
  }
  return lines;
}

/** Plus grande taille à laquelle le verset tient entier dans la carte. */
export function verseSize(text: string, format: CardFormat, creditLines = 1): number {
  const room = CARD[format].height - 2 * CARD[format].paddingY - FOOTER - (creditLines - 1) * CREDIT_LINE;
  const width = CARD_WIDTH - 2 * CARD_PADDING_X;
  for (let size = MAX_SIZE; size > MIN_SIZE; size -= 0.5) {
    if (countLines(text, width / (size * CHARACTER)) * size * CARD_LINE_HEIGHT <= room) return size;
  }
  return MIN_SIZE;
}

/** Verset d'une carte : les vers gardent leurs retours à la ligne, le titre d'un psaume est laissé de côté. */
export function cardText(text: string, layout: [string, number][] | null): string {
  if (!layout) return text;
  let at = 0;
  const parts = layout.map(([style, length]) => {
    const part = { style, text: text.slice(at, at + length).trim() };
    at += length + 1;
    return part;
  });
  const kept = parts.some((p) => p.style !== 'd') ? parts.filter((p) => p.style !== 'd') : parts;
  return kept.reduce((all, p) => (all ? `${all}${p.style.startsWith('q') ? '\n' : ' '}${p.text}` : p.text), '');
}
