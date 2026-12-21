import { dailyVerses } from '@/domain/dailyVerse';
import { addDays } from '@/domain/schedule';

const a = { start: 19023001, end: 19023003 };
const b = { start: 42015011, end: 42015032 };
const count = (r: { start: number; end: number }) => r.end - r.start + 1;

describe('verset du jour', () => {
  test('un verset par jour, puis retour au début du passage', () => {
    const q = dailyVerses('2026-12-30', 5, null, a, a, count);
    expect(q.map((x) => x.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(q.map((x) => x.index)).toEqual([0, 1, 2, 0, 1]);
  });
  test('garde le verset affiché, puis passe au passage suivant par son premier verset', () => {
    const kept = { ...a, date: '2026-12-21', index: 2 };
    const q = dailyVerses('2026-12-21', 3, kept, b, b, count);
    expect(q[0]).toEqual(kept);
    expect(q[1]).toEqual({ ...b, date: '2026-12-22', index: 0 });
    expect(q[2].index).toBe(1);
  });
  test('changement de mois et d’heure', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
});
