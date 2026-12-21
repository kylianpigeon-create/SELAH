/** Heures au format 'HH:MM', triées, sans doublon. */
export type Slots = string[];

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export const normalizeSlots = (slots: string[]): Slots => [...new Set(slots)].sort((a, b) => toMinutes(a) - toMinutes(b));

export function localDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Jours calendaires entre deux dates locales. Passe par UTC pour ignorer les changements d'heure. */
export function daysBetween(from: string, to: string): number {
  const utc = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/** Créneau en cours. Avant la première heure, le premier passage est déjà disponible. */
export function currentSlot(slots: Slots, now: Date): number {
  const minutes = now.getHours() * 60 + now.getMinutes();
  let index = 0;
  slots.forEach((s, i) => {
    if (toMinutes(s) <= minutes) index = i;
  });
  return index;
}

export function nextSlot(slots: Slots, now: Date): { time: string; tomorrow: boolean } {
  const next = slots[currentSlot(slots, now) + 1];
  return next ? { time: next, tomorrow: false } : { time: slots[0], tomorrow: true };
}

export function hourlySlots(everyHours: number, from: number, to: number): Slots {
  const slots: string[] = [];
  for (let h = from; h <= to; h += everyHours) slots.push(toTime(h * 60));
  return slots;
}

/** Retrouve l'intervalle régulier derrière une liste d'heures, pour rouvrir le réglage tel quel. */
export function readInterval(slots: Slots): { every: number; from: number; to: number } | null {
  if (slots.length < 3) return null;
  const minutes = slots.map(toMinutes);
  const step = minutes[1] - minutes[0];
  const regular = minutes.every((m, i) => m % 60 === 0 && (i === 0 || m - minutes[i - 1] === step));
  return regular && step % 60 === 0 ? { every: step / 60, from: minutes[0] / 60, to: minutes[minutes.length - 1] / 60 } : null;
}

/** Date locale décalée d'un nombre de jours. Passe par UTC pour ignorer les changements d'heure. */
export function addDays(date: string, days: number): string {
  return new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)) + days)).toISOString().slice(0, 10);
}
