import { CARD, CARD_LINE_HEIGHT, cardText, countLines, verseSize } from '@/domain/verseCard';

describe('carte de verset', () => {
  test('la taille baisse avec la longueur et le texte tient toujours', () => {
    const short = 'Au commencement, Dieu créa les cieux et la terre.';
    const long = 'province '.repeat(55).trim(); // 494 caractères : le plus long verset en compte 491
    expect(verseSize(short, 'post')).toBe(30);
    expect(verseSize(long, 'post')).toBeLessThan(18);
    expect(verseSize(long, 'story')).toBeGreaterThan(verseSize(long, 'post'));
    for (const format of ['post', 'story'] as const) {
      const size = verseSize(long, format);
      const room = CARD[format].height - 2 * CARD[format].paddingY - 62;
      expect(countLines(long, 296 / (size * 0.52)) * size * CARD_LINE_HEIGHT).toBeLessThanOrEqual(room);
    }
  });
  test('garde les vers et laisse le titre du psaume', () => {
    const text = 'Cantique de David. Le premier vers, Le second vers';
    expect(cardText(text, [['d', 18], ['q1', 16], ['q2', 14]])).toBe('Le premier vers,\nLe second vers');
    expect(cardText('Un titre seul', [['d', 13]])).toBe('Un titre seul');
    expect(cardText('Texte en prose', null)).toBe('Texte en prose');
  });
});
