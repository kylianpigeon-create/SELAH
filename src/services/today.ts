import * as content from '@/database/content';
import * as user from '@/database/user';
import { currentSlot, daysBetween, localDate } from '@/domain/schedule';
import { advanceCursor, choosePassage, isRead, type Choice } from '@/domain/selection';
import type { Mode, PassageRef, Range } from '@/domain/types';
import { useApp } from '@/stores/app';

export type Today = { state: 'reading'; passage: PassageRef; key: string; mode: Mode; read: boolean } | { state: 'finished'; pathId: string | null };

function choose(mode: Mode): Choice {
  const state = user.modeState(mode);
  const date = localDate(new Date());
  return choosePassage(mode, {
    ...state,
    nextGenerated: content.nextGenerated,
    nextChapter: content.nextChapter,
    pathItems: content.pathItems,
    readRanges: user.readings,
    curated: content.curated,
    proposedDaysAgo: () => new Map(user.lastProposals().map((p) => [p.id, daysBetween(p.localDate, date)])),
    random: Math.random,
  });
}

const readOn = (range: Range, date: string) => isRead(range, user.readings().filter((r) => r.localDate === date));

/** Passage du créneau en cours. Choisi une fois, puis relu : il ne change pas quand on rouvre l'app. */
export function getToday(now = new Date()): Today {
  const { mode, slotTimes } = useApp.getState().settings;
  const date = localDate(now);
  const slot = currentSlot(slotTimes, now);
  const saved = user.discovery(date, slot);
  if (saved) return { state: 'reading', passage: { id: saved.id, start: saved.start, end: saved.end }, key: saved.key, mode: saved.mode, read: readOn(saved, date) };
  const choice = choose(mode);
  if (choice.kind === 'finished') return { state: 'finished', pathId: user.modeState(mode).pathId };
  const made = user.writeDiscovery(date, slot, mode, choice.passage);
  return { state: 'reading', passage: choice.passage, key: made.key, mode, read: false };
}

/** Ce qui vient après, sans attendre le prochain créneau. */
export function getNext(): PassageRef | null {
  const choice = choose(useApp.getState().settings.mode);
  return choice.kind === 'passage' ? choice.passage : null;
}

/** Change de mode. La proposition du jour n'est remplacée que si elle n'est pas lue. */
export function switchMode(mode: Mode, pathId?: string | null) {
  const now = new Date();
  const { slotTimes } = useApp.getState().settings;
  const date = localDate(now);
  const slot = currentSlot(slotTimes, now);
  if (pathId) {
    user.writeModeState(mode, { ...user.modeState(mode), pathId });
    user.enroll(pathId);
  }
  const saved = user.discovery(date, slot);
  if (saved && !readOn(saved, date)) user.removeDiscovery(date, slot);
  useApp.getState().update({ mode });
}

/** Enregistre la lecture et renvoie de quoi l'annuler. */
export function markRead(passage: PassageRef): () => void {
  const now = new Date();
  const date = localDate(now);
  const { slotTimes, mode } = useApp.getState().settings;
  const saved = user.discovery(date, currentSlot(slotTimes, now));
  const linked = saved && saved.start === passage.start && saved.end === passage.end ? saved.key : null;
  const before = (['in_order', 'chapter'] as const).map((m) => [m, user.modeState(m)] as const);
  const id = user.addReading(passage, date, linked);

  for (const [m, state] of before) {
    if (state.cursor === null && m !== mode) continue; // mode jamais commencé
    const from = state.cursor ?? 0;
    const chapter = m === 'chapter' ? content.nextChapter(from) : null;
    const proposed = m === 'in_order' ? content.nextGenerated(from) : chapter && { start: chapter.id * 1000 + 1, end: chapter.id * 1000 + chapter.verses };
    if (proposed) user.writeModeState(m, { ...state, cursor: advanceCursor(state.cursor, proposed, passage) });
  }
  refreshPaths(passage);
  useApp.getState().touch();

  return () => {
    user.removeReading(id);
    before.forEach(([m, state]) => user.writeModeState(m, state));
    refreshPaths(passage);
    useApp.getState().touch();
  };
}

/** Commence ou termine les histoires et thèmes qui contiennent ce passage. */
function refreshPaths(passage: Range) {
  const read = user.readings();
  const enrolled = new Map(user.enrollments().map((e) => [e.pathId, e]));
  for (const p of content.paths('fr')) {
    const items = content.pathItems(p.id);
    if (!items.some((i) => i.start === passage.start && i.end === passage.end)) continue;
    const complete = items.every((i) => isRead(i, read));
    if (isRead(passage, read)) user.enroll(p.id);
    const done = !!enrolled.get(p.id)?.completedAt;
    if (complete !== done) user.setPathCompleted(p.id, complete ? new Date().toISOString() : null);
  }
}

export function toggleFavorite(passage: PassageRef) {
  user.setFavorite(passage, !user.isFavorite(passage));
  useApp.getState().touch();
}

export type PathProgress = { path: content.Path; read: number; next: PassageRef | null };
export function pathProgress(path: content.Path): PathProgress {
  const read = user.readings();
  const items = content.pathItems(path.id);
  return { path, read: items.filter((i) => isRead(i, read)).length, next: items.find((i) => !isRead(i, read)) ?? null };
}
