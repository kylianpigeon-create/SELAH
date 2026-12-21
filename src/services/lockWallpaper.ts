import { Asset } from 'expo-asset';
import { requireOptionalNativeModule } from 'expo';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { dailyVerses, type DailyVerse } from '@/domain/dailyVerse';
import { localDate } from '@/domain/schedule';
import type { Range } from '@/domain/types';
import { cardText } from '@/domain/verseCard';
import { useApp } from '@/stores/app';
import { getNext, getToday } from './today';

export type Look = {
  size: 'small' | 'medium' | 'large';
  align: 'left' | 'center' | 'right';
  tone: 'light' | 'dark';
  /** Haut du verset et limite basse à ne pas dépasser, en dp depuis le haut de l'écran. */
  top: number;
  bottom: number;
  photo: string;
  source: 'photo' | 'selah';
};
export type Entry = DailyVerse & { text: string; reference: string };
export type Fit = { fontSize: number; height: number; top: number; veil: number; /** Coupées par Android : l'aperçu les reprend telles quelles. */ lines: string[] };
export type Status = Look & { entries: Entry[]; replaced: boolean };

/** Absent hors Android : la ligne des réglages reste alors masquée. */
const native = requireOptionalNativeModule<{
  isSupported: () => boolean;
  status: () => string | null;
  fit: (look: string, text: string) => Fit;
  prepare: (address: string, landscape: boolean) => Promise<string>;
  save: (config: string) => Promise<void>;
  updateEntries: (entries: string) => Promise<void>;
  stop: () => Promise<void>;
  pickPhoto: () => Promise<string | null>;
}>('LockWallpaper');

const DAYS = 30;

export const canSetWallpaper = native?.isSupported() ?? false;

export function readWallpaper(): Status | null {
  const status = native?.status();
  return status ? (JSON.parse(status) as Status) : null;
}

const versesOf = (range: Range) => {
  const rows = content.verses(range, useApp.getState().settings.translationId);
  const numbered = rows.filter((r) => r.verse > 0);
  return numbered.length ? numbered : rows;
};

/** Versets des trente prochains jours, écrits dans la traduction et la langue actuelles. */
export function upcomingVerses(previous: Entry[] = []): Entry[] {
  const { translationId, appLang, mode } = useApp.getState().settings;
  const date = localDate(new Date());
  const today = getToday();
  const passage: Range = today.state === 'reading' ? today.passage : (user.readings()[0] ?? content.curated()[0]);
  // Au hasard, chaque tirage serait différent : le prochain passage attend la prochaine ouverture de l'app.
  const next = today.state === 'reading' && !today.read ? passage : mode === 'random' ? null : getNext();
  const kept = previous.find((e) => e.date === date) ?? null;
  return dailyVerses(date, DAYS, kept && { date, start: kept.start, end: kept.end, index: kept.index }, passage, next, (r) => versesOf(r).length).map((e) => {
    const rows = versesOf(e);
    const row = rows[e.index % rows.length];
    return { ...e, text: cardText(row.text, row.layout), reference: content.reference(row, translationId, appLang) };
  });
}

export const fitVerse = (look: Look, text: string): Fit => native!.fit(JSON.stringify(look), text);

/** Photo de la personne, recadrée à l'écran. Rien si elle ferme le sélecteur. */
export async function choosePhoto(): Promise<string | null> {
  const picked = await native!.pickPhoto();
  return picked ? native!.prepare(picked, false) : null;
}

export async function selahPhoto(): Promise<string> {
  const asset = await Asset.fromModule(require('../../assets/brand/visuel.jpg')).downloadAsync();
  return native!.prepare(asset.localUri ?? asset.uri, true);
}

export async function saveWallpaper(look: Look, entries: Entry[]) {
  await native!.save(JSON.stringify({ ...look, entries }));
  useApp.getState().touch();
}

export async function stopWallpaper() {
  await native!.stop();
  useApp.getState().touch();
}

/** Suit la lecture, la langue et la traduction. Ne touche plus au fond si le téléphone en affiche un autre. */
export async function syncWallpaper() {
  const status = readWallpaper();
  if (!status || status.replaced) return;
  const entries = upcomingVerses(status.entries);
  if (JSON.stringify(entries) !== JSON.stringify(status.entries)) await native!.updateEntries(JSON.stringify(entries));
}
