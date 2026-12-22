import { randomUUID } from 'expo-crypto';
import type { Lang, Range } from '@/domain/types';
import { userDb } from './connection';

export type Settings = {
  appLang: Lang;
  translationId: string;
  /** Heure du rappel, 'HH:MM'. */
  reminderTime: string;
  remindersEnabled: boolean;
};
const now = () => new Date().toISOString();

type SettingsRow = { app_lang: Lang; translation_id: string; slot_times: string; reminders_enabled: number };

export function readSettings(lang: Lang): Settings {
  const db = userDb();
  db.runSync('INSERT OR IGNORE INTO settings (id, app_lang, translation_id, updated_at) VALUES (1, ?, ?, ?)', lang, lang === 'fr' ? 'lsg1910' : 'web', now());
  const r = db.getFirstSync<SettingsRow>('SELECT * FROM settings WHERE id = 1')!;
  return {
    appLang: r.app_lang, translationId: r.translation_id,
    reminderTime: JSON.parse(r.slot_times)[0] ?? '07:30', remindersEnabled: !!r.reminders_enabled,
  };
}

export function writeSettings(s: Settings) {
  userDb().runSync(
    `UPDATE settings SET app_lang = ?, translation_id = ?, slot_times = ?, reminders_enabled = ?, updated_at = ? WHERE id = 1`,
    s.appLang, s.translationId, JSON.stringify([s.reminderTime]), s.remindersEnabled ? 1 : 0, now(),
  );
}

export const favorites = () => userDb().getAllSync<Range>('SELECT verse_start_id AS start, verse_end_id AS end FROM favorites WHERE deleted_at IS NULL ORDER BY created_at DESC');

export const isFavorite = (r: Range) => !!userDb().getFirstSync('SELECT 1 FROM favorites WHERE verse_start_id = ? AND verse_end_id = ? AND deleted_at IS NULL', r.start, r.end);

export function setFavorite(p: Range, on: boolean) {
  const at = now();
  if (!on) userDb().runSync('UPDATE favorites SET deleted_at = ?, updated_at = ? WHERE verse_start_id = ? AND verse_end_id = ? AND deleted_at IS NULL', at, at, p.start, p.end);
  else if (!isFavorite(p)) userDb().runSync('INSERT INTO favorites (id, passage_id, verse_start_id, verse_end_id, created_at, updated_at) VALUES (?, NULL, ?, ?, ?, ?)', randomUUID(), p.start, p.end, at, at);
}

export const recordView = (verse: number) =>
  userDb().runSync(
    `INSERT INTO passage_views (verse_start_id, verse_end_id, viewed_at) VALUES (?, ?, ?)
     ON CONFLICT (verse_start_id, verse_end_id) DO UPDATE SET viewed_at = excluded.viewed_at`, verse, verse, now(),
  );

/** Versets déjà affichés, du plus récent au plus ancien. */
export const seenVerses = () => userDb().getAllSync<{ id: number }>('SELECT verse_start_id AS id FROM passage_views WHERE verse_start_id = verse_end_id ORDER BY viewed_at DESC').map((r) => r.id);
