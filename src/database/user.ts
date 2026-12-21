import { randomUUID } from 'expo-crypto';
import type { Lang, Mode, PassageRef, Range, SupportLevel } from '@/domain/types';
import { userDb } from './connection';

export type Settings = {
  mode: Mode;
  supportLevel: SupportLevel;
  appLang: Lang;
  translationId: string;
  slotTimes: string[];
  remindersEnabled: boolean;
  onboardedAt: string | null;
};
export type ModeState = { cursor: number | null; pathId: string | null };
export type Discovery = PassageRef & { key: string; mode: Mode };
export type Reading = PassageRef & { readAt: string; localDate: string };
export type Enrollment = { pathId: string; startedAt: string; completedAt: string | null };

const now = () => new Date().toISOString();

type SettingsRow = { mode: Mode; support_level: SupportLevel; app_lang: Lang; translation_id: string; slot_times: string; reminders_enabled: number; onboarded_at: string | null };

export function readSettings(lang: Lang): Settings {
  const db = userDb();
  db.runSync('INSERT OR IGNORE INTO settings (id, app_lang, translation_id, updated_at) VALUES (1, ?, ?, ?)', lang, lang === 'fr' ? 'lsg1910' : 'web', now());
  const r = db.getFirstSync<SettingsRow>('SELECT * FROM settings WHERE id = 1')!;
  return {
    mode: r.mode, supportLevel: r.support_level, appLang: r.app_lang, translationId: r.translation_id,
    slotTimes: JSON.parse(r.slot_times), remindersEnabled: !!r.reminders_enabled, onboardedAt: r.onboarded_at,
  };
}

export function writeSettings(s: Settings) {
  userDb().runSync(
    `UPDATE settings SET mode = ?, support_level = ?, app_lang = ?, translation_id = ?, slot_times = ?, reminders_enabled = ?, onboarded_at = ?, updated_at = ? WHERE id = 1`,
    s.mode, s.supportLevel, s.appLang, s.translationId, JSON.stringify(s.slotTimes), s.remindersEnabled ? 1 : 0, s.onboardedAt, now(),
  );
}

export function modeState(mode: Mode): ModeState {
  return userDb().getFirstSync<ModeState>('SELECT cursor_verse_id AS cursor, path_id AS pathId FROM mode_states WHERE mode = ?', mode) ?? { cursor: null, pathId: null };
}

export function writeModeState(mode: Mode, state: ModeState) {
  userDb().runSync(
    `INSERT INTO mode_states (mode, cursor_verse_id, path_id, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (mode) DO UPDATE SET cursor_verse_id = excluded.cursor_verse_id, path_id = excluded.path_id, updated_at = excluded.updated_at`,
    mode, state.cursor, state.pathId, now(),
  );
}

export function discovery(localDate: string, slot: number): Discovery | null {
  return userDb().getFirstSync<Discovery>(
    'SELECT id AS key, mode, passage_id AS id, verse_start_id AS start, verse_end_id AS end FROM discoveries WHERE local_date = ? AND slot = ?', localDate, slot,
  );
}

export function writeDiscovery(localDate: string, slot: number, mode: Mode, p: PassageRef): Discovery {
  const db = userDb();
  const key = randomUUID();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM discoveries WHERE local_date = ? AND slot = ?', localDate, slot);
    db.runSync('INSERT INTO discoveries (id, local_date, slot, mode, passage_id, verse_start_id, verse_end_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', key, localDate, slot, mode, p.id, p.start, p.end, now());
  });
  return { ...p, key, mode };
}

export const removeDiscovery = (localDate: string, slot: number) => userDb().runSync('DELETE FROM discoveries WHERE local_date = ? AND slot = ?', localDate, slot);

export const lastProposals = () => userDb().getAllSync<{ id: string; localDate: string }>('SELECT passage_id AS id, MAX(local_date) AS localDate FROM discoveries WHERE passage_id IS NOT NULL GROUP BY passage_id');

const READING = 'passage_id AS id, verse_start_id AS start, verse_end_id AS end, read_at AS readAt, local_date AS localDate';

export function addReading(p: PassageRef, localDate: string, discoveryKey: string | null): string {
  const id = randomUUID();
  const at = now();
  userDb().runSync('INSERT INTO reading_events (id, passage_id, verse_start_id, verse_end_id, discovery_id, read_at, local_date, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, p.id, p.start, p.end, discoveryKey, at, localDate, at);
  return id;
}

export const removeReading = (id: string) => userDb().runSync('UPDATE reading_events SET deleted_at = ?, updated_at = ? WHERE id = ?', now(), now(), id);

export const readings = () => userDb().getAllSync<Reading>(`SELECT ${READING} FROM reading_events WHERE deleted_at IS NULL ORDER BY read_at DESC`);

export const lastReading = (r: Range) =>
  userDb().getFirstSync<Reading>(`SELECT ${READING} FROM reading_events WHERE deleted_at IS NULL AND verse_start_id <= ? AND verse_end_id >= ? ORDER BY read_at DESC LIMIT 1`, r.start, r.end);

export const favorites = () => userDb().getAllSync<PassageRef>('SELECT passage_id AS id, verse_start_id AS start, verse_end_id AS end FROM favorites WHERE deleted_at IS NULL ORDER BY created_at DESC');

export const isFavorite = (r: Range) => !!userDb().getFirstSync('SELECT 1 FROM favorites WHERE verse_start_id = ? AND verse_end_id = ? AND deleted_at IS NULL', r.start, r.end);

export function setFavorite(p: PassageRef, on: boolean) {
  const at = now();
  if (!on) userDb().runSync('UPDATE favorites SET deleted_at = ?, updated_at = ? WHERE verse_start_id = ? AND verse_end_id = ? AND deleted_at IS NULL', at, at, p.start, p.end);
  else if (!isFavorite(p)) userDb().runSync('INSERT INTO favorites (id, passage_id, verse_start_id, verse_end_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', randomUUID(), p.id, p.start, p.end, at, at);
}

export const recordView = (p: PassageRef) =>
  userDb().runSync(
    `INSERT INTO passage_views (verse_start_id, verse_end_id, passage_id, viewed_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (verse_start_id, verse_end_id) DO UPDATE SET viewed_at = excluded.viewed_at`, p.start, p.end, p.id, now(),
  );

export const enrollments = () => userDb().getAllSync<Enrollment>('SELECT path_id AS pathId, started_at AS startedAt, completed_at AS completedAt FROM path_enrollments ORDER BY started_at DESC');

export const enroll = (pathId: string) => userDb().runSync('INSERT OR IGNORE INTO path_enrollments (path_id, started_at, updated_at) VALUES (?, ?, ?)', pathId, now(), now());

export const setPathCompleted = (pathId: string, at: string | null) => userDb().runSync('UPDATE path_enrollments SET completed_at = ?, updated_at = ? WHERE path_id = ?', at, now(), pathId);
