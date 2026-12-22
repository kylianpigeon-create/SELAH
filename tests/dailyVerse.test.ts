import { drawVerse, verseOfDay, versesFrom } from '@/domain/dailyVerse';
import { addDays, daysBetween } from '@/domain/schedule';

const picks = Array.from({ length: 10 }, (_, i) => 19023001 + i);

describe('verset du jour', () => {
  test('le même toute la journée, un autre le lendemain, tous passent avant de recommencer', () => {
    const days = versesFrom('2026-12-25', 10, picks);
    expect(new Set(days.map((d) => d.verse)).size).toBe(10);
    expect(days[0]).toEqual({ date: '2026-12-25', verse: verseOfDay('2026-12-25', picks) });
    expect(days[7].date).toBe('2027-01-01');
    expect(verseOfDay('2027-01-04', picks)).toBe(days[0].verse);
  });
  test('un téléphone réglé dans le passé affiche quand même un verset', () => {
    expect(picks).toContain(verseOfDay('2020-05-17', picks));
  });
});

describe('un autre verset', () => {
  test('jamais celui à l’écran, ni les derniers lus', () => {
    const seen = picks.slice(0, 7);
    for (const r of [0, 0.4, 0.999]) expect(picks.slice(7)).toContain(drawVerse(picks, seen, seen[0], () => r));
    for (const r of [0, 0.5, 0.999]) expect(drawVerse(picks, [], picks[3], () => r)).not.toBe(picks[3]);
  });
  test('quand tout a été lu, les plus anciens reviennent', () => {
    expect(picks.slice(7)).toContain(drawVerse(picks, picks, picks[0], () => 0.999));
  });
});

test("les dates suivent le calendrier, pas l'heure d'été", () => {
  expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
});
